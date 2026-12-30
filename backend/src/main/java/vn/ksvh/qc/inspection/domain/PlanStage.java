package vn.ksvh.qc.inspection.domain;

/**
 * Trạng thái kế hoạch hiển thị cho người dùng, theo sơ đồ "Luồng trạng thái Kế hoạch" (25/09/2026).
 * Suy ra từ PlanStatus và trạng thái các phiếu, không lưu cột.
 */
public enum PlanStage {
    DRAFT,
    PENDING_APPROVAL,
    REJECTED,
    /** Đã duyệt, chưa nhà hàng nào bắt đầu chấm. */
    APPROVED,
    /** Đã có nhà hàng bắt đầu chấm, còn tiêu chí chưa được xác nhận. */
    IN_PROGRESS,
    /** Mọi nhà hàng đã nộp và không còn lỗi tồn đọng. */
    COMPLETED;

    /** total, started, finished: số nhà hàng phải kiểm tra / đã bắt đầu / đã nộp và hết lỗi (không tính phiếu huỷ). */
    public static PlanStage of(PlanStatus status, int total, int started, int finished) {
        return switch (status) {
            case DRAFT -> DRAFT;
            case PENDING_APPROVAL -> PENDING_APPROVAL;
            case REJECTED -> REJECTED;
            case APPROVED -> finished >= total ? COMPLETED : started > 0 ? IN_PROGRESS : APPROVED;
        };
    }
}
