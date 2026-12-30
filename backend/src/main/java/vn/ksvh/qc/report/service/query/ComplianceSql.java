package vn.ksvh.qc.report.service.query;

/**
 * Điểm tuân thủ dùng chung cho dashboard và báo cáo (DOMAIN_SPEC §8): cộng mức ảnh hưởng của tiêu chí Đạt trên tổng
 * mức ảnh hưởng đã chấm; tiêu chí có lỗi đã bỏ sau khiếu nại (DISMISSED) được coi là Đạt, N/A không tính.
 */
public final class ComplianceSql {

    /**
     * Mỗi phiếu đúng một dòng (inspection_id, pass_weight, total_weight) để join vào câu tổng hợp mà không nhân dòng.
     * Dùng trong FROM, đặt bí danh sau dấu ngoặc.
     */
    public static final String SCORES_BY_INSPECTION = """
            (SELECT it.inspection_id,
                    SUM(CASE WHEN it.result = 'PASS' OR EXISTS (
                            SELECT 1 FROM findings df WHERE df.inspection_item_id = it.id AND df.status = 'DISMISSED')
                        THEN it.base_impact ELSE 0 END) AS pass_weight,
                    SUM(it.base_impact) AS total_weight
             FROM inspection_items it
             WHERE it.result IN ('PASS', 'FAIL')
             GROUP BY it.inspection_id)
            """;

    /** Phiếu đã nộp; phiếu mới giao, đang chấm và đã huỷ chưa có kết quả nên không tính vào báo cáo. */
    static final String SUBMITTED = "('SUBMITTED', 'AWAITING_ACK', 'COMPLETED')";
    /** Nhãn hiển thị khi {@link #percentOrNull} không có tỷ lệ. */
    static final String NOT_RATED = "Chưa chấm";

    private ComplianceSql() {
    }

    /** % tuân thủ, một chữ số thập phân; chưa chấm tiêu chí nào thì 100. */
    static double percent(long passWeight, long totalWeight) {
        return totalWeight > 0 ? round1(passWeight * 100.0 / totalWeight) : 100.0;
    }

    /** Như {@link #percent} nhưng trả null khi chưa chấm tiêu chí nào, để báo cáo không hiện nhầm 100%. */
    static Double percentOrNull(long passWeight, long totalWeight) {
        return totalWeight > 0 ? percent(passWeight, totalWeight) : null;
    }

    static double round1(double value) {
        return Math.round(value * 10.0) / 10.0;
    }
}
