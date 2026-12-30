package vn.ksvh.qc.inspection.api.event;

public record FindingResponseReminderEvent(Long storeManagerId, String restaurantName, long findingCount) {
}
