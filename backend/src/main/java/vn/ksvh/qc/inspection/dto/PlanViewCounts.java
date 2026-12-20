package vn.ksvh.qc.inspection.dto;

/** Số kế hoạch trong từng tab (PlanView). */
public record PlanViewCounts(long pending, long running, long late, long done, long draft) {
}
