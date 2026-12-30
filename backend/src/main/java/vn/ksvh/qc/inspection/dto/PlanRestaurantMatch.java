package vn.ksvh.qc.inspection.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import vn.ksvh.qc.inspection.domain.InspectionStatus;

/** Nhà hàng trong kế hoạch khớp từ khoá tìm kiếm, kèm phiếu đang ở bước nào. */
public record PlanRestaurantMatch(
        Long assignmentId,
        String restaurantName,
        /** Trống = kế hoạch chưa duyệt hoặc chưa tạo phiếu. */
        @Schema(nullable = true) Long inspectionId,
        @Schema(nullable = true) InspectionStatus inspectionStatus
) {
}
