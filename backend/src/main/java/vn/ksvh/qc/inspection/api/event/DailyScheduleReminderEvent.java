package vn.ksvh.qc.inspection.api.event;

import java.util.List;

/**
 * Sự kiện nhắc lịch buổi sáng gửi tới chuyên viên KSVH có phiếu đang mở / cần thực hiện.
 */
public record DailyScheduleReminderEvent(
        Long inspectorId,
        int taskCount,
        List<String> restaurantNames
) {
}
