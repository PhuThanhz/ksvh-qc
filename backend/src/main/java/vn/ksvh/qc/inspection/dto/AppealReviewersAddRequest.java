package vn.ksvh.qc.inspection.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** Trưởng nhóm / Quản lý KSVH mời thêm người thẩm định vào khiếu nại đang xét. */
public record AppealReviewersAddRequest(
        @NotEmpty(message = "Vui lòng chọn ít nhất một người thẩm định")
        List<@NotNull Long> reviewerIds
) {
}
