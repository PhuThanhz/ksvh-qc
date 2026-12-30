package vn.ksvh.qc.report.service.query;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.report.dto.InspectorProductivityReportResponse;
import vn.ksvh.qc.report.dto.InspectorProductivityReportResponse.InspectorProductivityItem;
import vn.ksvh.qc.report.dto.ReportFilter;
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
public class InspectorProductivityReportService {

    private final JdbcTemplate jdbc;
    private final Clock clock;

    /** Tổng của cả đội, tính lại từ số gốc chứ không lấy trung bình của các dòng. */
    private static final class Totals {
        long assigned, completed, timed, findings, m3m4;
        double minutes;
    }

    public InspectorProductivityReportResponse getInspectorProductivity(ReportFilter filter) {
        return new InspectorProductivityReportResponse(query(filter, new Totals()));
    }

    private List<InspectorProductivityItem> query(ReportFilter filter, Totals totals) {
        LocalDate today = BusinessDates.today(clock);
        LocalDate from = filter.safeFrom(today.minusMonths(3).withDayOfMonth(1));
        LocalDate to = filter.safeTo(today);

        List<Object> params = new ArrayList<>();
        params.add(Date.valueOf(from));
        params.add(Date.valueOf(to.plusDays(1)));

        StringBuilder extraWhere = new StringBuilder();
        if (filter.inspectorId() != null) {
            extraWhere.append(" AND u.id = ?");
            params.add(filter.inspectorId());
        }

        String sql = """
                SELECT
                    u.id as inspector_id,
                    u.username as inspector_username,
                    u.full_name as inspector_name,
                    COUNT(i.id) as total_assigned,
                    COUNT(CASE WHEN i.status = 'COMPLETED' THEN 1 END) as completed_count,
                    COUNT(coalesce(i.submitted_at, i.completed_at)) as timed_count,
                    COALESCE(SUM(EXTRACT(EPOCH FROM (coalesce(i.submitted_at, i.completed_at) - coalesce(i.checkin_at, i.created_at))) / 60.0), 0) as duration_min,
                    COALESCE(SUM(f.total), 0) as total_findings,
                    COALESCE(SUM(f.m3m4), 0) as m3m4_count
                FROM users u
                JOIN user_roles ur ON ur.user_id = u.id
                JOIN roles ro ON ur.role_id = ro.id
                LEFT JOIN inspections i ON i.inspector_id = u.id AND i.created_at >= ?::timestamp AND i.created_at < ?::timestamp
                LEFT JOIN (
                    SELECT inspection_id, COUNT(*) AS total,
                           COUNT(*) FILTER (WHERE upper(risk_level_code) IN ('M3', 'M4')) AS m3m4
                    FROM findings WHERE status <> 'DISMISSED' GROUP BY inspection_id
                ) f ON f.inspection_id = i.id
                WHERE ro.code = 'KSVH_INSPECTOR' AND u.active = true
                """ + extraWhere + "\n" + """
                GROUP BY u.id, u.username, u.full_name
                ORDER BY completed_count DESC, total_findings DESC
                """;

        return jdbc.query(sql, (rs, rowNum) -> {
            long completed = rs.getLong("completed_count");
            long findings = rs.getLong("total_findings");
            long timed = rs.getLong("timed_count");
            double minutes = rs.getDouble("duration_min");
            totals.assigned += rs.getLong("total_assigned");
            totals.completed += completed;
            totals.timed += timed;
            totals.minutes += minutes;
            totals.findings += findings;
            totals.m3m4 += rs.getLong("m3m4_count");
            return new InspectorProductivityItem(
                    rs.getLong("inspector_id"),
                    rs.getString("inspector_username"),
                    rs.getString("inspector_name"),
                    rs.getLong("total_assigned"),
                    completed,
                    average(minutes, timed),
                    findings,
                    rs.getLong("m3m4_count"),
                    average(findings, completed)
            );
        }, params.toArray());
    }

    private static double average(double sum, long count) {
        return count > 0 ? ComplianceSql.round1(sum / count) : 0.0;
    }

    public byte[] exportInspectorProductivityExcel(ReportFilter filter) {
        Totals t = new Totals();
        List<InspectorProductivityItem> items = query(filter, t);
        InspectorProductivityItem total = new InspectorProductivityItem(0L, "TỔNG CỘNG", null, t.assigned, t.completed,
                average(t.minutes, t.timed), t.findings, t.m3m4, average(t.findings, t.completed));
        ExcelSheet<InspectorProductivityItem> sheet = ExcelSheet.of("Năng suất chuyên viên", "BÁO CÁO NĂNG SUẤT CHUYÊN VIÊN KIỂM SOÁT VẬN HÀNH", items)
                .logo()
                .totalRow(total)
                .column("Tài khoản", 14, InspectorProductivityItem::inspectorUsername)
                .column("Họ và tên", 24, InspectorProductivityItem::inspectorFullName)
                .column("Phiếu được giao", 16, InspectorProductivityItem::totalAssigned)
                .column("Đã hoàn thành", 15, InspectorProductivityItem::completedInspections)
                .column("Thời gian chấm TB (phút)", 24, InspectorProductivityItem::avgDurationMinutes)
                .column("Tổng lỗi phát hiện", 18, InspectorProductivityItem::totalFindingsFound)
                .column("Lỗi M3/M4", 12, InspectorProductivityItem::m3m4Count)
                .column("TB lỗi / phiếu", 15, InspectorProductivityItem::avgFindingsPerInspection);

        return ExcelWriter.export(List.of(sheet));
    }
}
