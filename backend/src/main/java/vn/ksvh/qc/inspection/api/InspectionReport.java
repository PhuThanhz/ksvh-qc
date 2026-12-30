package vn.ksvh.qc.inspection.api;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/**
 * Nội dung biên bản của một phiếu, cùng số liệu với màn chi tiết phiếu để bản PDF không lệch với màn hình.
 *
 * @param kind            PERIODIC | SURPRISE | VERIFICATION
 * @param mode            ON_SITE | REMOTE
 * @param locationStatus  VERIFIED | OUTSIDE_RADIUS | UNVERIFIED | REMOTE, null khi chưa check-in
 * @param templateName    tên mẫu phiếu, hoặc tên các chuyên đề với phiếu không dùng mẫu; null khi không có cả hai
 * @param complianceScore % tuân thủ sau khiếu nại; null khi phiếu chưa nộp hoặc chưa chấm
 * @param maxRiskLevel    mức rủi ro cao nhất M1–M4; null khi không có lỗi
 */
public record InspectionReport(
        String code,
        String status,
        String kind,
        String mode,
        String restaurantName,
        String templateName,
        String inspectorName,
        String locationStatus,
        Double checkinDistanceM,
        Instant createdAt,
        Instant checkinAt,
        Instant submittedAt,
        int totalCriteria,
        int passedCriteria,
        int failedCriteria,
        int naCriteria,
        BigDecimal complianceScore,
        int totalRiskScore,
        String maxRiskLevel,
        String notes,
        List<FailedItem> failedItems
) {
    /** @param dismissed lỗi đã được bỏ sau khiếu nại */
    public record FailedItem(String criterionCode, String criterionName, String groupName, int baseImpact,
                             String comment, List<String> evidenceKeys, boolean dismissed) {
    }
}
