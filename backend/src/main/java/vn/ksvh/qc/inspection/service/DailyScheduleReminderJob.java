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

import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

/**
 * Chạy mỗi sáng 07:30 giờ Việt Nam: tổng hợp các phiếu ASSIGNED / IN_PROGRESS của từng chuyên viên
 * và phát sự kiện nhắc việc đầu ngày.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class DailyScheduleReminderJob {

    private final InspectionRepository inspectionRepository;
    private final OrgUnitLookupApi orgUnitLookupApi;
    private final ApplicationEventPublisher eventPublisher;

    @Scheduled(cron = "0 30 7 * * *", zone = "Asia/Ho_Chi_Minh")
    @Transactional(readOnly = true)
    void run() {
        List<Inspection> openTasks = inspectionRepository.findByStatusIn(
                List.of(InspectionStatus.ASSIGNED, InspectionStatus.IN_PROGRESS));
        if (openTasks.isEmpty()) {
            return;
        }
        Map<Long, List<Inspection>> byInspector = openTasks.stream()
                .filter(i -> i.getInspectorId() != null)
                .collect(Collectors.groupingBy(Inspection::getInspectorId));
        if (byInspector.isEmpty()) {
            return;
        }
        List<Long> restaurantIds = openTasks.stream()
                .map(Inspection::getRestaurantId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(restaurantIds);

        byInspector.forEach((inspectorId, list) -> {
            List<String> names = list.stream()
                    .map(i -> {
                        OrgUnitRef ref = restaurants.get(i.getRestaurantId());
                        return ref != null ? ref.name() : ("Nhà hàng #" + i.getRestaurantId());
                    })
                    .distinct()
                    .limit(3)
                    .toList();
            eventPublisher.publishEvent(new DailyScheduleReminderEvent(inspectorId, list.size(), names));
        });
        log.info("Job nhắc lịch sáng 07:30: đã gửi tóm tắt công việc cho {} chuyên viên", byInspector.size());
    }
}
