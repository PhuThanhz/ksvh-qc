package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.api.event.DailyScheduleReminderEvent;
import vn.ksvh.qc.inspection.domain.Inspection;
import vn.ksvh.qc.inspection.domain.InspectionRepository;
import vn.ksvh.qc.inspection.domain.InspectionStatus;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;

import vn.ksvh.qc.shared.util.BusinessDates;

import java.time.Clock;
import java.time.LocalDate;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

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
    private final ApplicationEventPublisher eventPublisher;
    private final Clock clock;

    @Scheduled(cron = "0 30 7 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional(readOnly = true)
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
        if (byInspector.isEmpty()) {
            return;
        }
        List<Long> restaurantIds = todays.values().stream()
                .map(Inspection::getRestaurantId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(restaurantIds);

        byInspector.forEach((inspectorId, list) -> {
            int scheduled = (int) list.stream().filter(i -> exactDate.get(i.getId())).count();
            List<String> names = list.stream()
                    .map(i -> {
                        OrgUnitRef ref = restaurants.get(i.getRestaurantId());
                        return ref != null ? ref.name() : ("Nhà hàng #" + i.getRestaurantId());
                    })
                    .distinct()
                    .limit(3)
                    .toList();
            eventPublisher.publishEvent(new DailyScheduleReminderEvent(inspectorId, scheduled, list.size() - scheduled, names));
        });
        log.info("Job nhắc lịch sáng 07:30: đã gửi lịch hôm nay ({}) cho {} chuyên viên", today, byInspector.size());
    }
}
