package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.api.event.FindingOverdueEvent;
import vn.ksvh.qc.inspection.api.event.FindingResponseReminderEvent;
import vn.ksvh.qc.inspection.api.event.RemediationDigestEvent;
import vn.ksvh.qc.inspection.domain.Finding;
import vn.ksvh.qc.inspection.domain.FindingEvent;
import vn.ksvh.qc.inspection.domain.FindingEventRepository;
import vn.ksvh.qc.inspection.domain.FindingRepository;
import vn.ksvh.qc.inspection.domain.InspectionItem;
import vn.ksvh.qc.inspection.domain.InspectionItemRepository;
import vn.ksvh.qc.inspection.service.finding.FindingRemediationService;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.shared.util.BusinessDates;

import java.time.Clock;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Stream;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
class FindingMorningNotifications {

    private final FindingEventRepository findingEvents;
    private final FindingRepository findings;
    private final InspectionItemRepository items;
    private final OrgUnitLookupApi orgUnits;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional
    public void sendOverdueNotifications() {
        var now = clock.instant();
        var today = BusinessDates.today(clock);
        var pending = findingEvents.findUnnotifiedOverdueEvents(
                today.atStartOfDay(BusinessDates.ZONE).toInstant(),
                today.plusDays(1).atStartOfDay(BusinessDates.ZONE).toInstant());
        if (pending.isEmpty()) return;

        var byId = findings.findAllById(pending.stream().map(FindingEvent::getFindingId).distinct().toList())
                .stream().collect(Collectors.toMap(Finding::getId, Function.identity()));
        var restaurants = orgUnits.findRefs(byId.values().stream().map(Finding::getRestaurantId).distinct().toList());
        var criteria = items.findAllById(byId.values().stream().map(Finding::getInspectionItemId).distinct().toList())
                .stream().collect(Collectors.toMap(InspectionItem::getId, InspectionItem::getCriterionName));
        for (var entry : pending) {
            var finding = byId.get(entry.getFindingId());
            if (finding != null) {
                var restaurant = restaurants.get(finding.getRestaurantId());
                events.publishEvent(new FindingOverdueEvent(
                        finding.getId(), finding.getRestaurantId(),
                        restaurant == null ? "#" + finding.getRestaurantId() : restaurant.name(),
                        criteria.getOrDefault(finding.getInspectionItemId(), "Tiêu chí #" + finding.getCriterionId()),
                        finding.getCalculatedScore(), finding.getDeadlineDate()));
            }
            entry.markOverdueNotified(now);
        }
    }

    @Transactional
    public void sendResponseReminders() {
        var now = clock.instant();
        var today = now.atZone(BusinessDates.ZONE).toLocalDate();
        var counts = findings.countAwaitingResponseByRestaurant(now.minus(Duration.ofHours(24)));
        if (counts.isEmpty()) return;

        var restaurants = orgUnits.findRefs(counts.stream().map(row -> (Long) row[0]).toList());
        for (var row : counts) {
            Long restaurantId = (Long) row[0];
            OrgUnitRef restaurant = restaurants.get(restaurantId);
            if (restaurant != null && restaurant.storeManagerUserId() != null
                    && findings.claimResponseReminder(restaurantId, today) == 1) {
                events.publishEvent(new FindingResponseReminderEvent(
                        restaurant.storeManagerUserId(), restaurant.name(), (Long) row[1]));
            }
        }
    }

    @Transactional
    public void sendRemediationDigest() {
        var today = BusinessDates.today(clock);
        var tomorrow = today.plusDays(1);
        var statuses = FindingRemediationService.OVERDUE_STATUSES;
        var start = today.atStartOfDay(BusinessDates.ZONE).toInstant();
        var end = tomorrow.atStartOfDay(BusinessDates.ZONE).toInstant();
        var overdue = countsByRestaurant(findings.countSubmittedOverdueByRestaurant(statuses, start, end));
        var due = countsByRestaurant(findings.countSubmittedDueByRestaurant(statuses, tomorrow, start, end));
        var ids = Stream.concat(overdue.keySet().stream(), due.keySet().stream()).distinct().sorted().toList();
        if (ids.isEmpty()) return;

        var restaurants = orgUnits.findRefs(ids);
        var entries = ids.stream().map(id -> new RemediationDigestEvent.Restaurant(
                restaurants.containsKey(id) ? restaurants.get(id).name() : "Nhà hàng #" + id,
                overdue.getOrDefault(id, 0L), due.getOrDefault(id, 0L))).toList();
        events.publishEvent(new RemediationDigestEvent(today, entries));
    }

    private static Map<Long, Long> countsByRestaurant(List<Object[]> rows) {
        return rows.stream().collect(Collectors.toMap(row -> (Long) row[0], row -> (Long) row[1]));
    }
}
