package vn.ksvh.qc.inspection.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FindingSubmitRemediationRequest(
        @NotBlank(message = "Bắt buộc có ảnh/video bằng chứng khắc phục")
        String remediationEvidenceUrls,

        @Size(max = 2000, message = "Ghi chú khắc phục tối đa 2000 ký tự")
        String remediationNote,

        /** Bắt buộc với lỗi M3, M4 (server kiểm tra theo mức của lỗi). */
        @Size(max = 2000, message = "Nguyên nhân tối đa 2000 ký tự")
        String rootCause,

        /** Bắt buộc với lỗi M3, M4 (server kiểm tra theo mức của lỗi). */
        @Size(max = 2000, message = "Cách phòng tái diễn tối đa 2000 ký tự")
        String preventiveAction
) {
}
