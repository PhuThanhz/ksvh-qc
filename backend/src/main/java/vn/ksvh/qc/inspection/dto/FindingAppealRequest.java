package vn.ksvh.qc.inspection.dto;

import jakarta.validation.constraints.NotBlank;

/** Người thẩm định do hệ thống tự chọn, Cửa hàng trưởng không gửi danh sách. */
public record FindingAppealRequest(
        @NotBlank(message = "Bắt buộc nhập lý do khiếu nại")
        String appealReason,

        String appealEvidenceUrls
) {
}
