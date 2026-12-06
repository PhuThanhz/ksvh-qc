package vn.ksvh.qc.inspection.dto;

import io.swagger.v3.oas.annotations.media.Schema;
import vn.ksvh.qc.inspection.domain.InspectionKind;
import vn.ksvh.qc.inspection.domain.InspectionMode;
import vn.ksvh.qc.inspection.domain.InspectionStatus;
import vn.ksvh.qc.inspection.domain.PlanStatus;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Một mục lịch công tác của Chuyên viên KSVH (hoặc lịch kiểm tra tại nhà hàng của CHT).
 * Kết hợp phân công từ kế hoạch và các phiếu kiểm tra độc lập (đột xuất / nghiệm thu).
 */
public record MyScheduleItemResponse(
        @Schema(nullable = true) Long assignmentId,
        @Schema(nullable = true) Long planId,
        @Schema(nullable = true) String planCode,
        @Schema(nullable = true) String planTitle,
        @Schema(nullable = true) PlanStatus planStatus,
        @Schema(nullable = true) LocalDate planStartDate,
        @Schema(nullable = true) LocalDate planEndDate,
        LocalDate date,
        boolean exactDate,
        Long restaurantId,
        @Schema(nullable = true) String restaurantCode,
        @Schema(nullable = true) String restaurantName,
        Long inspectorId,
        @Schema(nullable = true) String inspectorName,
        @Schema(nullable = true) String templateName,
        List<String> topicNames,
        InspectionKind inspectionType,
        @Schema(nullable = true) InspectionMode inspectionMode,
        @Schema(nullable = true) Long inspectionId,
        @Schema(nullable = true) String inspectionCode,
        @Schema(nullable = true) InspectionStatus inspectionStatus,
        @Schema(nullable = true) BigDecimal complianceScore
) {
}
