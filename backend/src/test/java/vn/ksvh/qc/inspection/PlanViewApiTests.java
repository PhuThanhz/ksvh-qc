package vn.ksvh.qc.inspection;

import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.time.LocalDate;
import java.util.List;
import java.util.stream.StreamSupport;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Tiến độ kế hoạch và các tab Chờ duyệt / Đang chạy / Trễ hạn / Đã xong / Nháp. */
class PlanViewApiTests extends ApiTestSupport {

    private static final List<String> VIEWS = List.of("PENDING", "RUNNING", "LATE", "DONE", "DRAFT");

    private long inspector;
    private long company;
    private long template;
    private int seq;
    private LocalDate today;

    @Test
    void progressAndViewsFollowInspectionStatus() throws Exception {
        today = LocalDate.now(vn.ksvh.qc.shared.util.BusinessDates.ZONE);
        inspector = insertUser("pv_qc", RoleCodes.KSVH_INSPECTOR);
        company = jdbc.queryForObject("INSERT INTO companies(code, name) VALUES (?, 'C') RETURNING id", Long.class, "PV-" + suffix);
        template = jdbc.queryForObject("INSERT INTO inspection_templates(code, name) VALUES (?, 'T') RETURNING id", Long.class, "PVT-" + suffix);
        JsonNode before = fetch("/api/v1/inspection-plans/view-counts");

        // Đang chạy, có trễ: 1 đã nộp, 1 đã huỷ (không tính), 1 chưa nộp quá hạn, 1 có hạn riêng còn xa
        long late = plan("LATE", "APPROVED", today.minusDays(1));
        assign(late, "COMPLETED", null, null);
        assign(late, "CANCELLED", null, null);
        assign(late, "ASSIGNED", today.minusDays(3), null);
        assign(late, "IN_PROGRESS", null, today.plusDays(5));
        // Hạn hôm nay thì chưa trễ
        long running = plan("RUN", "APPROVED", today);
        assign(running, "ASSIGNED", today, null);
        long done = plan("DONE", "APPROVED", today.minusDays(1));
        assign(done, "COMPLETED", null, null);
        assign(done, "AWAITING_ACK", null, null);
        assign(done, "CANCELLED", null, null);
        // Đã nộp hết nhưng còn lỗi chưa xử lý xong thì chưa hoàn thành, cũng không tính trễ hạn
        long resolving = plan("FIX", "APPROVED", today.minusDays(1));
        assign(resolving, "SUBMITTED", null, null);
        assign(resolving, "COMPLETED", null, null);
        // Chờ duyệt: ngày dự kiến đã qua thì cảnh báo, nhưng không tính trễ hạn
        long pending = plan("PEND", "PENDING_APPROVAL", today.minusDays(1));
        assign(pending, null, today.minusDays(4), null);
        assign(pending, null, null, null);
        plan("DRAFT", "DRAFT", today);
        plan("REJ", "REJECTED", today);

        assertProgress(late, 3, 1, 1, 1);
        assertProgress(running, 1, 0, 0, 0);
        assertProgress(done, 2, 2, 0, 0);
        assertProgress(pending, 2, 0, 0, 1);
        assertProgress(resolving, 2, 2, 0, 0);

        assertStage(late, "IN_PROGRESS", 2, 0);
        assertStage(running, "APPROVED", 0, 0);
        assertStage(done, "COMPLETED", 2, 0);
        assertStage(resolving, "IN_PROGRESS", 2, 1);
        assertStage(pending, "PENDING_APPROVAL", 0, 0);

        assertThat(codes("view", "PENDING")).containsExactly("PEND");
        assertThat(codes("view", "RUNNING")).containsExactlyInAnyOrder("LATE", "RUN", "FIX");
        assertThat(codes("view", "LATE")).containsExactly("LATE");
        assertThat(codes("view", "DONE")).containsExactly("DONE");
        assertThat(codes("view", "DRAFT")).containsExactlyInAnyOrder("DRAFT", "REJ");

        JsonNode after = fetch("/api/v1/inspection-plans/view-counts");
        List<Integer> added = List.of(1, 3, 1, 1, 2);
        for (int i = 0; i < VIEWS.size(); i++) {
            String key = VIEWS.get(i).toLowerCase();
            assertThat(after.get(key).asLong() - before.get(key).asLong()).as(key).isEqualTo((long) added.get(i));
        }
    }

    @Test
    void filtersByDeadlineMonth() throws Exception {
        company = jdbc.queryForObject("INSERT INTO companies(code, name) VALUES (?, 'C') RETURNING id", Long.class, "PVM-" + suffix);
        plan("FEB1", "DRAFT", LocalDate.of(2028, 2, 1));
        plan("FEB29", "DRAFT", LocalDate.of(2028, 2, 29));
        plan("MAR1", "DRAFT", LocalDate.of(2028, 3, 1));
        assertThat(codes("month", "2028-02-15")).containsExactlyInAnyOrder("FEB1", "FEB29");
    }

    /** Gõ tên nhà hàng: ra các kế hoạch có nhà hàng đó, kèm phiếu đang ở bước nào; tìm theo tiêu đề vẫn như cũ. */
    @Test
    void searchesByRestaurantName() throws Exception {
        inspector = insertUser("pvs_qc", RoleCodes.KSVH_INSPECTOR);
        company = jdbc.queryForObject("INSERT INTO companies(code, name) VALUES (?, 'C') RETURNING id", Long.class, "PVS-" + suffix);
        template = jdbc.queryForObject("INSERT INTO inspection_templates(code, name) VALUES (?, 'T') RETURNING id", Long.class, "PVST-" + suffix);
        LocalDate end = LocalDate.of(2028, 5, 31);
        long running = plan("NAME1", "APPROVED", end);
        assign(running, "IN_PROGRESS", null, null);
        assign(running, "ASSIGNED", null, null);
        assign(plan("NAME2", "DRAFT", end), null, null, null);
        assign(plan("NAME3", "DRAFT", end), null, null, null);
        // Nhà hàng 1 và 3 (theo thứ tự tạo) mang tên cần tìm
        String name = "Quán Thử " + suffix;
        jdbc.update("UPDATE org_units SET name = ? WHERE code IN (?, ?)", name, "PV1-" + suffix, "PV3-" + suffix);

        JsonNode items = read(mvc.perform(get("/api/v1/inspection-plans").param("size", "50").param("keyword", "quán thử " + suffix)
                        .with(as(1L, PermissionCodes.PLAN_READ))).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString()).get("items");
        assertThat(items.size()).isEqualTo(2);
        for (JsonNode p : items) {
            JsonNode matched = p.get("matchedRestaurants");
            assertThat(matched.size()).isEqualTo(1);
            assertThat(matched.get(0).get("restaurantName").asString()).isEqualTo(name);
            if (p.get("id").asLong() == running) {
                assertThat(matched.get(0).get("inspectionStatus").asString()).isEqualTo("IN_PROGRESS");
            } else {
                assertThat(p.get("planCode").asString()).startsWith("NAME2");
                assertThat(matched.get(0).get("inspectionId").isNull()).isTrue();
            }
        }
        assertThat(fetch("/api/v1/inspection-plans?size=1").get("items").get(0).get("matchedRestaurants").size()).isZero();
    }

    @Test
    void viewCountsRequirePlanRead() throws Exception {
        mvc.perform(get("/api/v1/inspection-plans/view-counts").with(as(1L, PermissionCodes.FINDING_VERIFY)))
                .andExpect(status().isForbidden());
    }

    private void assertProgress(long planId, int total, int submitted, int late, int pastScheduled) throws Exception {
        JsonNode p = fetch("/api/v1/inspection-plans/" + planId).get("progress");
        assertThat(List.of(p.get("total").asInt(), p.get("submitted").asInt(), p.get("late").asInt(), p.get("pastScheduled").asInt()))
                .containsExactly(total, submitted, late, pastScheduled);
    }

    private void assertStage(long planId, String stage, int started, int resolving) throws Exception {
        JsonNode p = fetch("/api/v1/inspection-plans/" + planId);
        assertThat(p.get("stage").asString()).isEqualTo(stage);
        assertThat(p.get("progress").get("started").asInt()).isEqualTo(started);
        assertThat(p.get("progress").get("resolving").asInt()).isEqualTo(resolving);
    }

    private List<String> codes(String param, String value) throws Exception {
        JsonNode items = fetch("/api/v1/inspection-plans?size=50&keyword=" + suffix + "&" + param + "=" + value).get("items");
        return StreamSupport.stream(items.spliterator(), false)
                .map(p -> p.get("planCode").asString().split("-")[0]).toList();
    }

    private JsonNode fetch(String url) throws Exception {
        return read(mvc.perform(get(url).with(as(1L, PermissionCodes.PLAN_READ)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private long plan(String code, String status, LocalDate end) {
        return jdbc.queryForObject("""
                INSERT INTO inspection_plans(plan_code, title, start_date, end_date, status)
                VALUES (?, 'Kế hoạch', ?, ?, ?) RETURNING id""", Long.class, code + "-" + suffix, end.minusDays(20), end, status);
    }

    /** inspectionStatus null = chưa sinh phiếu. */
    private void assign(long planId, String inspectionStatus, LocalDate scheduled, LocalDate deadline) {
        String code = "PV" + (++seq) + "-" + suffix;
        long store = jdbc.queryForObject("""
                INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m)
                VALUES (?, ?, 'NH', 'RESTAURANT', 10.7, 106.6, 150) RETURNING id""", Long.class, company, code);
        Long inspection = inspectionStatus == null ? null : jdbc.queryForObject("""
                INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, status)
                VALUES (?, ?, ?, ?, ?) RETURNING id""", Long.class, code, store, template, inspector, inspectionStatus);
        jdbc.update("""
                INSERT INTO inspection_plan_assignments(plan_id, restaurant_id, inspector_id, template_id, scheduled_date, deadline, inspection_id)
                VALUES (?, ?, ?, ?, ?, ?, ?)""", planId, store, inspector, template, scheduled, deadline, inspection);
    }
}
