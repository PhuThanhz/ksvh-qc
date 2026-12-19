package vn.ksvh.qc.inspection.api.event;

import java.util.List;

/**
 * Sự kiện nhắc lịch buổi sáng gửi tới chuyên viên KSVH: các phiếu chưa gửi có ngày dự kiến là hôm nay.
 *
 * @param scheduledCount  số phiếu có ngày kiểm tra (dòng phân công) đúng hôm nay
 * @param dueCount        số phiếu không có ngày kiểm tra, hạn hoàn thành kế hoạch là hôm nay
 * @param restaurantNames tên vài nhà hàng để xem nhanh (tối đa 3)
 */
public record DailyScheduleReminderEvent(
        Long inspectorId,
        int scheduledCount,
        int dueCount,
        List<String> restaurantNames
) {
    public int taskCount() {
        return scheduledCount + dueCount;
    }
}
