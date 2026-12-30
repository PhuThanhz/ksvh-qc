package vn.ksvh.qc.inspection.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/** Ảnh đại diện (object key) của những người liên quan đến lỗi; trống = chưa có ảnh. */
public record FindingAvatars(
        @Schema(nullable = true) String inspector,
        @Schema(nullable = true) String storeManager,
        @Schema(nullable = true) String obm,
        @Schema(nullable = true) String verifiedBy,
        @Schema(nullable = true) String appealConcludedBy
) {
    public static final FindingAvatars EMPTY = new FindingAvatars(null, null, null, null, null);
}
