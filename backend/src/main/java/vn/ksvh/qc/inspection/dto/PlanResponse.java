package vn.ksvh.qc.inspection.dto;

import vn.ksvh.qc.inspection.domain.InspectionPlan;
import vn.ksvh.qc.inspection.domain.PlanStage;
import vn.ksvh.qc.inspection.domain.PlanStatus;

import java.time.Instant;
import java.util.List;
import java.time.LocalDate;

public record PlanResponse(
        Long id,
        String planCode,
        vn.ksvh.qc.inspection.domain.InspectionKind inspectionKind,
        String title,
        LocalDate startDate,
        LocalDate endDate,
        PlanStatus status,
        /** Trạng thái hiển thị, gồm Đang thực hiện / Hoàn thành tính từ các phiếu. */
        PlanStage stage,
        String rejectionReason,
        String notes,
        Long createdBy,
        String createdByName,
        Long approvedBy,
        String approvedByName,
        Instant approvedAt,
        Instant createdAt,
        Instant updatedAt,
        int assignmentCount,
        PlanProgress progress,
        /** Chi tiết phân công: chỉ trả ở API xem chi tiết; danh sách để rỗng. */
        List<PlanAssignmentResponse> assignments,
        /** Nhà hàng khớp từ khoá; chỉ có ở danh sách khi đang tìm kiếm. */
        List<PlanRestaurantMatch> matchedRestaurants
) {
    public static PlanResponse from(InspectionPlan p, String createdByName, String approvedByName,
                                    int assignmentCount, PlanProgress progress,
                                    List<PlanAssignmentResponse> assignments) {
        return from(p, createdByName, approvedByName, assignmentCount, progress, assignments, List.of());
    }

    public static PlanResponse from(InspectionPlan p, String createdByName, String approvedByName,
                                    int assignmentCount, PlanProgress progress,
                                    List<PlanAssignmentResponse> assignments,
                                    List<PlanRestaurantMatch> matchedRestaurants) {
        return new PlanResponse(
                p.getId(),
                p.getPlanCode(),
                p.getInspectionKind(),
                p.getTitle(),
                p.getStartDate(),
                p.getEndDate(),
                p.getStatus(),
                PlanStage.of(p.getStatus(), progress.total(), progress.started(), progress.finished()),
                p.getRejectionReason(),
                p.getNotes(),
                p.getCreatedBy(),
                createdByName,
                p.getApprovedBy(),
                approvedByName,
                p.getApprovedAt(),
                p.getCreatedAt(),
                p.getUpdatedAt(),
                assignmentCount,
                progress,
                assignments,
                matchedRestaurants
        );
    }
}
