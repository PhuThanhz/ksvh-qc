package vn.ksvh.qc.inspection.api.event;

public record InspectionSubmittedEvent(
        Long inspectionId,
        String inspectionCode,
        Long restaurantId,
        String restaurantName,
        Long inspectorId,
        int findingsCount,
        /** true = phiếu nghiệm thu khắc phục; findingsCount khi đó là số lỗi nghiệm thu chưa đạt. */
        boolean verification
) {
}
