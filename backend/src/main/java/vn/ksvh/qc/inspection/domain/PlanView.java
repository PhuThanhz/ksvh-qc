package vn.ksvh.qc.inspection.domain;

/** Nhóm kế hoạch theo việc cần làm (tab của trang Kế hoạch). Phiếu đã huỷ không tính là việc còn lại. */
public enum PlanView {
    /** Chờ duyệt. */
    PENDING,
    /** Đã duyệt, còn nhà hàng chưa nộp biên bản (gồm cả trễ hạn) hoặc còn lỗi chưa xử lý xong. */
    RUNNING,
    /** Đã duyệt, có nhà hàng quá hạn hoàn thành mà chưa nộp biên bản. */
    LATE,
    /** Đã duyệt, mọi nhà hàng đã nộp biên bản và không còn lỗi tồn đọng. */
    DONE,
    /** Bản nháp hoặc bị từ chối: chờ người lập sửa và gửi lại. */
    DRAFT
}
