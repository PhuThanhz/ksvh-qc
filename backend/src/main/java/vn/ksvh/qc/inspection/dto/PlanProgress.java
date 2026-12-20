package vn.ksvh.qc.inspection.dto;

import io.swagger.v3.oas.annotations.media.Schema;

/** Tiến độ kế hoạch, không tính phiếu đã huỷ. */
public record PlanProgress(
        @Schema(description = "Số nhà hàng phải kiểm tra") int total,
        @Schema(description = "Số nhà hàng đã nộp biên bản") int submitted,
        @Schema(description = "Số nhà hàng quá hạn hoàn thành mà chưa nộp; chỉ tính kế hoạch đã duyệt") int late,
        @Schema(description = "Số nhà hàng có ngày dự kiến đã qua mà chưa nộp") int pastScheduled,
        @Schema(description = "Số nhà hàng đã bắt đầu chấm (gồm cả đã nộp)") int started,
        @Schema(description = "Số nhà hàng đã nộp nhưng còn lỗi chưa xử lý xong") int resolving) {

    public static final PlanProgress EMPTY = new PlanProgress(0, 0, 0, 0, 0, 0);

    /** Số nhà hàng đã nộp và hết lỗi tồn đọng. */
    public int finished() {
        return submitted - resolving;
    }
}
