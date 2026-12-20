package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.api.event.DailyScheduleReminderEvent;
import vn.ksvh.qc.inspection.api.event.InspectionAssignmentDigestEvent;
import vn.ksvh.qc.inspection.domain.Inspection;
import vn.ksvh.qc.inspection.domain.InspectionRepository;
import vn.ksvh.qc.inspection.domain.InspectionStatus;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import vn.ksvh.qc.shared.util.BusinessDates;

import java.time.Clock;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Chạy mỗi sáng 07:30 giờ Việt Nam: với từng chuyên viên, tổng hợp các phiếu ASSIGNED / IN_PROGRESS có ngày dự kiến
 * là hôm nay (ngày kiểm tra của dòng phân công, hoặc hạn hoàn thành kế hoạch nếu không có ngày kiểm tra) và phát
 * sự kiện nhắc việc đầu ngày. Phiếu không thuộc kế hoạch (không có ngày dự kiến) không được nhắc ở đây.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class DailyScheduleReminderJob {

    private static final List<InspectionStatus> OPEN_STATUSES = List.of(InspectionStatus.ASSIGNED, InspectionStatus.IN_PROGRESS);

    private final InspectionRepository inspectionRepository;
    private final OrgUnitLookupApi orgUnitLookupApi;
    private final UserAccountApi userAccountApi;
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    @Scheduled(cron = "0 30 7 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional
    void run() {
        LocalDate today = BusinessDates.today(clock);
        Map<Long, Inspection> todays = new LinkedHashMap<>();
        // id phiếu -> có ngày kiểm tra cụ thể (true) hay chỉ đến hạn hoàn thành kế hoạch (false)
        Map<Long, Boolean> exactDate = new HashMap<>();
        for (Object[] row : inspectionRepository.findPlannedOn(OPEN_STATUSES, today)) {
            Inspection ins = (Inspection) row[0];
            todays.putIfAbsent(ins.getId(), ins);
            exactDate.merge(ins.getId(), row[1] != null, Boolean::logicalOr);
        }
        Map<Long, List<Inspection>> byInspector = todays.values().stream()
                .filter(i -> i.getInspectorId() != null)
                .collect(Collectors.groupingBy(Inspection::getInspectorId, LinkedHashMap::new, Collectors.toList()));
        List<Inspection> overdue = inspectionRepository.findPlannedBefore(OPEN_STATUSES, today);
        List<Inspection> relevant = Stream.concat(todays.values().stream(), overdue.stream()).toList();
        if (relevant.isEmpty()) return;

        List<Long> restaurantIds = relevant.stream().map(Inspection::getRestaurantId)
                .filter(Objects::nonNull).distinct().toList();
        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(restaurantIds);
        Map<Long, UserSummary> inspectors = userAccountApi.findSummaries(relevant.stream().map(Inspection::getInspectorId)
                .filter(Objects::nonNull).distinct().toList());

        eventPublisher.publishEvent(new InspectionAssignmentDigestEvent(today,
                digestEntries(List.copyOf(todays.values()), restaurants, inspectors),
                digestEntries(overdue, restaurants, inspectors)));

        byInspector.forEach((inspectorId, list) -> {
            int scheduled = (int) list.stream().filter(i -> exactDate.get(i.getId())).count();
            List<String> names = list.stream()
                    .map(i -> restaurantName(i.getRestaurantId(), restaurants))
                    .distinct()
                    .limit(3)
                    .toList();
            eventPublisher.publishEvent(new DailyScheduleReminderEvent(inspectorId, scheduled, list.size() - scheduled, names));
        });
        log.info("Job nhắc lịch sáng 07:30: đã gửi lịch hôm nay ({}) cho {} chuyên viên", today, byInspector.size());
    }

    private List<InspectionAssignmentDigestEvent.Assignment> digestEntries(
            List<Inspection> inspections, Map<Long, OrgUnitRef> restaurants, Map<Long, UserSummary> inspectors) {
        return inspections.stream().map(inspection -> {
            UserSummary inspector = inspectors.get(inspection.getInspectorId());
            return new InspectionAssignmentDigestEvent.Assignment(inspection.getRestaurantId(),
                    restaurantName(inspection.getRestaurantId(), restaurants),
                    inspector != null ? inspector.fullName() : "Chưa rõ chuyên viên");
        }).toList();
    }

    private static String restaurantName(Long id, Map<Long, OrgUnitRef> restaurants) {
        OrgUnitRef restaurant = restaurants.get(id);
        return restaurant != null ? restaurant.name() : "Nhà hàng #" + id;
    }
}
