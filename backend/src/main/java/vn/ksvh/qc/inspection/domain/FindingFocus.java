package vn.ksvh.qc.inspection.domain;

/** Nhóm lỗi cần chú ý trên trang Tổng quan. Định nghĩa phải khớp số đếm trong DashboardService. */
public enum FindingFocus {
    /** Mọi lỗi chưa đóng và chưa bị bỏ. */
    ACTIVE,
    /** Lỗi đang mở đã quá hạn khắc phục ít nhất một lần. */
    OVERDUE,
    /** Lỗi đang mở ở mức M3, M4. */
    HIGH_RISK
}
