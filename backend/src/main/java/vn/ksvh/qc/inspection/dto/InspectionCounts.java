package vn.ksvh.qc.inspection.dto;

/** Số phiếu còn việc phải làm, trong phạm vi người dùng được xem. late là một phần của assigned + inProgress. */
public record InspectionCounts(long late, long assigned, long inProgress, long submitted, long awaitingAck) {
}
