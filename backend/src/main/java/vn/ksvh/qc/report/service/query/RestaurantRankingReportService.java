package vn.ksvh.qc.report.service.query;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.report.dto.ReportFilter;
import vn.ksvh.qc.report.dto.RestaurantRankingReportResponse;
import vn.ksvh.qc.report.dto.RestaurantRankingReportResponse.RestaurantRankingItem;
import vn.ksvh.qc.shared.excel.ExcelSheet;
import vn.ksvh.qc.shared.excel.ExcelWriter;
import vn.ksvh.qc.shared.util.BusinessDates;

import java.sql.Date;
import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class RestaurantRankingReportService {

    private final JdbcTemplate jdbc;
    private final Clock clock;

    /** Tổng toàn bộ nhà hàng trong báo cáo, tính lại từ số gốc chứ không lấy trung bình của các dòng. */
    private static final class Totals {
        long inspections, passWeight, totalWeight, findings, open, m1, m2, m3, m4;
        double scoreSum;
    }

    public RestaurantRankingReportResponse getRestaurantRankings(ReportFilter filter) {
        return new RestaurantRankingReportResponse(query(filter, new Totals()));
    }

    private List<RestaurantRankingItem> query(ReportFilter filter, Totals totals) {
        LocalDate today = BusinessDates.today(clock);
        LocalDate from = filter.safeFrom(today.minusMonths(3).withDayOfMonth(1));
        LocalDate to = filter.safeTo(today);

        List<Object> params = new ArrayList<>();
        params.add(Date.valueOf(from));
        params.add(Date.valueOf(to.plusDays(1)));

        StringBuilder extraWhere = new StringBuilder();
        if (filter.companyId() != null) {
            extraWhere.append(" AND r.company_id = ?");
            params.add(filter.companyId());
        }
        if (filter.restaurantId() != null) {
            extraWhere.append(" AND r.id = ?");
            params.add(filter.restaurantId());
        }

        String sql = """
                SELECT
                    r.id as rest_id,
                    r.code as rest_code,
                    r.name as rest_name,
                    c.name as comp_name,
                    m.full_name as store_manager_name,
                    COALESCE(i.inspection_count, 0) as inspection_count,
                    COALESCE(i.pass_weight, 0) as pass_weight,
                    COALESCE(i.total_weight, 0) as total_weight,
                    COALESCE(f.finding_count, 0) as finding_count,
                    COALESCE(f.score_sum, 0) as score_sum,
                    COALESCE(f.open_findings, 0) as open_findings,
                    COALESCE(f.m1, 0) as m1_count,
                    COALESCE(f.m2, 0) as m2_count,
                    COALESCE(f.m3, 0) as m3_count,
                    COALESCE(f.m4, 0) as m4_count
                FROM org_units r
                JOIN companies c ON r.company_id = c.id
                LEFT JOIN users m ON r.store_manager_user_id = m.id
                LEFT JOIN (
                    SELECT i.restaurant_id, COUNT(*) AS inspection_count,
                           SUM(s.pass_weight) AS pass_weight, SUM(s.total_weight) AS total_weight
                    FROM inspections i
                    LEFT JOIN """ + ComplianceSql.SCORES_BY_INSPECTION + """
                    s ON s.inspection_id = i.id
                    WHERE i.status IN """ + ComplianceSql.SUBMITTED + """
                     AND i.created_at >= ?::timestamp AND i.created_at < ?::timestamp
                    GROUP BY i.restaurant_id
                ) i ON i.restaurant_id = r.id
                LEFT JOIN (
                    SELECT restaurant_id, COUNT(*) AS finding_count, SUM(calculated_score) AS score_sum,
                           COUNT(*) FILTER (WHERE status <> 'CLOSED') AS open_findings,
                           COUNT(*) FILTER (WHERE status <> 'CLOSED' AND upper(risk_level_code) = 'M1') AS m1,
                           COUNT(*) FILTER (WHERE status <> 'CLOSED' AND upper(risk_level_code) = 'M2') AS m2,
                           COUNT(*) FILTER (WHERE status <> 'CLOSED' AND upper(risk_level_code) = 'M3') AS m3,
                           COUNT(*) FILTER (WHERE status <> 'CLOSED' AND upper(risk_level_code) = 'M4') AS m4
                    FROM findings
                    WHERE status <> 'DISMISSED' AND created_at >= ?::timestamp AND created_at < ?::timestamp
                    GROUP BY restaurant_id
                ) f ON f.restaurant_id = r.id
                WHERE r.unit_type = 'RESTAURANT' AND r.active = true
                """ + extraWhere + "\n" + """
                ORDER BY COALESCE(f.m4, 0) DESC, COALESCE(f.score_sum * 1.0 / f.finding_count, 0) DESC,
                         i.pass_weight * 1.0 / NULLIF(i.total_weight, 0) ASC NULLS LAST, r.code
                """;

        // Insert duplicate params for findings sub-clause
        params.add(2, Date.valueOf(from));
        params.add(3, Date.valueOf(to.plusDays(1)));

        return jdbc.query(sql, (rs, rowNum) -> {
            long passWeight = rs.getLong("pass_weight");
            long totalWeight = rs.getLong("total_weight");
            Double compliance = ComplianceSql.percentOrNull(passWeight, totalWeight);
            long findings = rs.getLong("finding_count");
            double scoreSum = rs.getDouble("score_sum");
            long m3 = rs.getLong("m3_count");
            long m4 = rs.getLong("m4_count");

            totals.inspections += rs.getLong("inspection_count");
            totals.passWeight += passWeight;
            totals.totalWeight += totalWeight;
            totals.findings += findings;
            totals.scoreSum += scoreSum;
            totals.open += rs.getLong("open_findings");
            totals.m1 += rs.getLong("m1_count");
            totals.m2 += rs.getLong("m2_count");
            totals.m3 += m3;
            totals.m4 += m4;

            String rankCategory;
            if (m4 > 0 || (compliance != null && compliance < 60.0)) {
                rankCategory = "Nguy cơ cao";
            } else if (m3 > 0 || (compliance != null && compliance < 75.0)) {
                rankCategory = "Cần lưu ý";
            } else if (compliance == null) {
                rankCategory = ComplianceSql.NOT_RATED;
            } else if (compliance >= 90.0) {
                rankCategory = "Tốt";
            } else {
                rankCategory = "Đạt";
            }

            return new RestaurantRankingItem(
                    rs.getLong("rest_id"),
                    rs.getString("rest_code"),
                    rs.getString("rest_name"),
                    rs.getString("comp_name"),
                    rs.getString("store_manager_name"),
                    rs.getLong("inspection_count"),
                    averageScore(scoreSum, findings),
                    compliance,
                    rs.getLong("open_findings"),
                    rs.getLong("m1_count"),
                    rs.getLong("m2_count"),
                    m3,
                    m4,
                    rankCategory
            );
        }, params.toArray());
    }

    private static double averageScore(double scoreSum, long findings) {
        return findings > 0 ? ComplianceSql.round1(scoreSum / findings) : 0.0;
    }

    public byte[] exportRestaurantRankingsExcel(ReportFilter filter) {
        Totals t = new Totals();
        List<RestaurantRankingItem> items = query(filter, t);
        RestaurantRankingItem total = new RestaurantRankingItem(0L, "TỔNG CỘNG", null, null, null, t.inspections,
                averageScore(t.scoreSum, t.findings), ComplianceSql.percentOrNull(t.passWeight, t.totalWeight),
                t.open, t.m1, t.m2, t.m3, t.m4, null);
        ExcelSheet<RestaurantRankingItem> sheet = ExcelSheet.of("Xếp hạng nhà hàng", "BÁO CÁO XẾP HẠNG RỦI RO & TUÂN THỦ NHÀ HÀNG", items)
                .logo()
                .totalRow(total)
                .column("Mã nhà hàng", 14, RestaurantRankingItem::restaurantCode)
                .column("Tên nhà hàng", 28, RestaurantRankingItem::restaurantName)
                .column("Công ty", 22, RestaurantRankingItem::companyName)
                .column("Cửa hàng trưởng", 20, RestaurantRankingItem::storeManagerName)
                .column("Số lượt chấm", 13, RestaurantRankingItem::inspectionCount)
                .column("% Tuân thủ", 13, it -> it.complianceRate() == null ? ComplianceSql.NOT_RATED : it.complianceRate() + "%")
                .column("Điểm rủi ro TB", 14, RestaurantRankingItem::averageScore)
                .column("Lỗi đang mở", 13, RestaurantRankingItem::openFindingsCount)
                .column("M1", 8, RestaurantRankingItem::m1Count)
                .column("M2", 8, RestaurantRankingItem::m2Count)
                .column("M3", 8, RestaurantRankingItem::m3Count)
                .column("M4", 8, RestaurantRankingItem::m4Count)
                .column("Xếp loại", 14, RestaurantRankingItem::rankCategory);

        return ExcelWriter.export(List.of(sheet));
    }
}
