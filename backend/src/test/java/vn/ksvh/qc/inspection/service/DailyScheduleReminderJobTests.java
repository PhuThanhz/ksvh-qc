package vn.ksvh.qc.inspection.service;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.shared.util.BusinessDates;
import vn.ksvh.qc.support.ApiTestSupport;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;

/** Job 07:30 chỉ nhắc phiếu có lịch / đến hạn đúng hôm nay, bằng loại thông báo riêng. */
@org.springframework.test.context.event.RecordApplicationEvents
class DailyScheduleReminderJobTests extends ApiTestSupport {

    @Autowired
    private DailyScheduleReminderJob job;

    @Autowired
    private Clock clock;

    @Autowired
    private org.springframework.test.context.event.ApplicationEvents events;

    @Test
    void remindsOnlyInspectionsScheduledOrDueToday() {
        LocalDate today = BusinessDates.today(clock);
        long qc = insertUser("qc_daily_" + suffix, RoleCodes.KSVH_INSPECTOR);
        long companyId = jdbc.queryForObject("INSERT INTO companies(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "C-DAY-" + suffix, "Công ty " + suffix);

        long farPlan = plan("KH-FAR-" + suffix, today, today.plusDays(20));
        long dueTodayPlan = plan("KH-DUE-" + suffix, today.minusDays(5), today);

        // 1. Kế hoạch cũ có ngày kiểm tra = hôm nay → nhắc (theo lịch)
        assign(farPlan, store(companyId, "A"), qc, today, "ASSIGNED");
        // 2. Ngày kiểm tra = ngày mai → không nhắc
        assign(farPlan, store(companyId, "B"), qc, today.plusDays(1), "ASSIGNED");
        // 3. Không có ngày kiểm tra, hạn hoàn thành kế hoạch = hôm nay → nhắc (đến hạn)
        assign(dueTodayPlan, store(companyId, "C"), qc, null, "IN_PROGRESS");
        // 4. Có lịch hôm nay nhưng đã gửi → không nhắc
        assign(farPlan, store(companyId, "D"), qc, today, "SUBMITTED");
        // 5. Phiếu lẻ không thuộc kế hoạch (không có ngày dự kiến) → không nhắc
        inspection(store(companyId, "E"), qc, "ASSIGNED", null);

        assign(farPlan, store(companyId, "F"), qc, today.minusDays(1), "IN_PROGRESS");
        assign(farPlan, store(companyId, "G"), qc, today.minusDays(1), "CANCELLED");
        assign(plan("KH-LATE-" + suffix, today.minusDays(5), today.minusDays(1)),
                store(companyId, "H"), qc, null, "ASSIGNED");

        job.run();

        var digest = events.stream(vn.ksvh.qc.inspection.api.event.InspectionAssignmentDigestEvent.class)
                .reduce((first, last) -> last).orElseThrow();
        assertThat(digest.overdue()).extracting(entry -> entry.restaurantName())
                .contains("Cửa hàng F-" + suffix, "Cửa hàng H-" + suffix)
                .doesNotContain("Cửa hàng G-" + suffix, "Cửa hàng E-" + suffix);


        List<Map<String, Object>> rows = jdbc.queryForList("SELECT type, title, body FROM notifications WHERE user_id = ?", qc);
        assertThat(rows).hasSize(1);
        Map<String, Object> n = rows.getFirst();
        assertThat(n.get("type")).isEqualTo("DAILY_SCHEDULE_REMINDER");
        assertThat(n.get("title")).isEqualTo("Lịch kiểm tra hôm nay");
        String body = n.get("body").toString();
        assertThat(body).contains("1 phiếu có lịch kiểm tra hôm nay").contains("1 phiếu đến hạn hoàn thành hôm nay");
        assertThat(body).contains("Cửa hàng A-" + suffix).contains("Cửa hàng C-" + suffix)
                .doesNotContain("Cửa hàng B-").doesNotContain("Cửa hàng D-").doesNotContain("Cửa hàng E-");
    }

    private long plan(String code, LocalDate start, LocalDate end) {
        return jdbc.queryForObject("""
                INSERT INTO inspection_plans(plan_code, title, start_date, end_date, status, inspection_kind)
                VALUES (?, ?, ?, ?, 'APPROVED', 'PERIODIC') RETURNING id
                """, Long.class, code, "Kế hoạch " + code, start, end);
    }

    private long store(long companyId, String name) {
        return jdbc.queryForObject("""
                INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m, active, created_at, updated_at)
                VALUES (?, ?, ?, 'RESTAURANT', 10.76, 106.66, 150, true, NOW(), NOW()) RETURNING id
                """, Long.class, companyId, "ST-" + name + "-" + suffix, "Cửa hàng " + name + "-" + suffix);
    }

    private long inspection(long storeId, long inspector, String status, Long planId) {
        return jdbc.queryForObject("""
                INSERT INTO inspections (code, plan_id, restaurant_id, inspector_id, inspection_type, inspection_mode, status, created_at, updated_at)
                VALUES (?, ?, ?, ?, 'SURPRISE', 'ON_SITE', ?, NOW(), NOW()) RETURNING id
                """, Long.class, "INS-" + storeId + "-" + suffix, planId, storeId, inspector, status);
    }

    private void assign(long planId, long storeId, long inspector, LocalDate scheduled, String inspectionStatus) {
        long insId = inspection(storeId, inspector, inspectionStatus, planId);
        jdbc.update("""
                INSERT INTO inspection_plan_assignments(plan_id, restaurant_id, inspector_id, scheduled_date, inspection_id)
                VALUES (?, ?, ?, ?, ?)
                """, planId, storeId, inspector, scheduled, insId);
    }
}
