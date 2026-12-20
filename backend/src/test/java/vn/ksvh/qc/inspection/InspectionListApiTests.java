package vn.ksvh.qc.inspection;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.JsonNode;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.shared.util.BusinessDates;
import vn.ksvh.qc.support.ApiTestSupport;

import java.sql.Timestamp;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.StreamSupport;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Danh sách biên bản: hạn chấm, trễ hạn, lọc tháng, tìm theo nhà hàng, số đếm và điểm sau khiếu nại. */
class InspectionListApiTests extends ApiTestSupport {

    private long inspector;
    private long manager;
    private long store;
    private long template;
    private final LocalDate today = LocalDate.now(BusinessDates.ZONE);

    @BeforeEach
    void fixtures() {
        inspector = insertUser("il_qc_" + suffix, RoleCodes.KSVH_INSPECTOR);
        manager = insertUser("il_cht_" + suffix, RoleCodes.STORE_MANAGER);
        long company = jdbc.queryForObject("INSERT INTO companies(code, name) VALUES (?, 'C') RETURNING id", Long.class, "IL-" + suffix);
        template = jdbc.queryForObject("INSERT INTO inspection_templates(code, name) VALUES (?, 'T') RETURNING id", Long.class, "ILT-" + suffix);
        store = jdbc.queryForObject("""
                INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m, store_manager_user_id)
                VALUES (?, ?, ?, 'RESTAURANT', 10.7, 106.6, 150, ?) RETURNING id""", Long.class,
                company, "IL-" + suffix, "Quán Biển " + suffix, manager);
    }

    @Test
    void lateUsesOwnDeadlineThenPlanDeadline() throws Exception {
        long plan = plan(today.minusDays(1));
        inspection("PLANLATE", "ASSIGNED", plan, null, null);
        inspection("OWNLATE", "IN_PROGRESS", plan(today.plusDays(9)), today.minusDays(2), null);
        inspection("OWNOK", "ASSIGNED", plan, today.plusDays(3), null);
        inspection("TODAY", "ASSIGNED", plan(today), null, null);
        inspection("DONE", "COMPLETED", plan, null, today.minusDays(5));
        inspection("NOPLAN", "ASSIGNED", null, null, null);

        assertThat(codes("&late=true")).containsExactlyInAnyOrder("PLANLATE", "OWNLATE");
        JsonNode own = item("OWNOK");
        assertThat(own.get("dueDate").asString()).isEqualTo(today.plusDays(3).toString());
        assertThat(item("NOPLAN").get("dueDate").isNull()).isTrue();

        // CHT chỉ đếm phiếu của nhà hàng mình
        JsonNode counts = fetch("/api/v1/inspections/counts", manager, PermissionCodes.INSPECTION_READ_OWN);
        assertThat(List.of(counts.get("late").asInt(), counts.get("assigned").asInt(), counts.get("inProgress").asInt(),
                counts.get("submitted").asInt(), counts.get("awaitingAck").asInt())).containsExactly(2, 4, 1, 0, 0);
    }

    @Test
    void monthUsesSubmittedDateThenDueDate() throws Exception {
        long march = plan(LocalDate.of(2028, 3, 31));
        inspection("SUBFEB", "COMPLETED", march, null, LocalDate.of(2028, 2, 29));
        inspection("SUBMAR", "COMPLETED", march, null, LocalDate.of(2028, 3, 1));
        inspection("OPENMAR", "ASSIGNED", march, null, null);
        inspection("OPENFEB", "ASSIGNED", march, LocalDate.of(2028, 2, 10), null);

        assertThat(codes("&month=2028-02-15")).containsExactlyInAnyOrder("SUBFEB", "OPENFEB");
        assertThat(codes("&month=2028-03-01")).containsExactlyInAnyOrder("SUBMAR", "OPENMAR");
    }

    @Test
    void searchesByRestaurantNameAndShowsScoreAfterAppeal() throws Exception {
        long id = inspection("SCORE", "COMPLETED", null, null, today);
        long group = jdbc.queryForObject("INSERT INTO criterion_groups(code, name) VALUES (?, 'G') RETURNING id", Long.class, "ILG-" + suffix);
        item(id, group, 1, "PASS", null);
        item(id, group, 2, "FAIL", "DISMISSED");
        item(id, group, 3, "FAIL", "OPEN");

        JsonNode found = fetchList("QUÁN BIỂN " + suffix, "").get(0);
        assertThat(found.get("code").asString()).isEqualTo("SCORE-" + suffix);
        assertThat(found.get("complianceScore").asDouble()).isEqualTo(33.33);
        assertThat(found.get("adjustedComplianceScore").asDouble()).isEqualTo(66.67);
        assertThat(fetch("/api/v1/inspections/" + id, 1L, PermissionCodes.INSPECTION_READ_ALL)
                .get("adjustedComplianceScore").asDouble()).isEqualTo(66.67);
    }

    private List<String> codes(String query) throws Exception {
        return StreamSupport.stream(fetchList(suffix, query).spliterator(), false)
                .map(i -> i.get("code").asString().split("-")[0]).toList();
    }

    private JsonNode item(String code) throws Exception {
        return fetchList(code + "-" + suffix, "").get(0);
    }

    private JsonNode fetchList(String keyword, String query) throws Exception {
        return read(mvc.perform(get("/api/v1/inspections?size=50" + query).param("keyword", keyword)
                        .with(asWithClaims(1L, PermissionCodes.INSPECTION_READ_ALL)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString(java.nio.charset.StandardCharsets.UTF_8)).get("items");
    }

    private JsonNode fetch(String url, long uid, String permission) throws Exception {
        return read(mvc.perform(get(url).with(asWithClaims(uid, permission)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private long plan(LocalDate end) {
        return jdbc.queryForObject("""
                INSERT INTO inspection_plans(plan_code, title, start_date, end_date, status)
                VALUES (?, 'KH', ?, ?, 'APPROVED') RETURNING id""", Long.class,
                "P" + end.toEpochDay() + "-" + suffix, end.minusDays(20), end);
    }

    private long inspection(String code, String status, Long plan, LocalDate deadline, LocalDate submitted) {
        long id = jdbc.queryForObject("""
                INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, status, plan_id, submitted_at)
                VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id""", Long.class, code + "-" + suffix, store, template, inspector, status, plan,
                submitted == null ? null : Timestamp.from(submitted.atStartOfDay(BusinessDates.ZONE).toInstant()));
        if (deadline != null) {
            jdbc.update("""
                    INSERT INTO inspection_plan_assignments(plan_id, restaurant_id, inspector_id, template_id, deadline, inspection_id)
                    VALUES (?, ?, ?, ?, ?, ?)""", plan, store, inspector, template, deadline, id);
        }
        return id;
    }

    private void item(long inspection, long group, int order, String result, String findingStatus) {
        String code = "ILC" + order + "-" + suffix;
        long criterion = jdbc.queryForObject("INSERT INTO criteria(group_id, code, name, base_impact) VALUES (?, ?, 'TC', 3) RETURNING id",
                Long.class, group, code);
        long item = jdbc.queryForObject("""
                INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, group_name, base_impact, result, sort_order)
                VALUES (?, ?, ?, 'TC', 'G', 3, ?, ?) RETURNING id""", Long.class, inspection, criterion, code, result, order);
        if (findingStatus != null) {
            jdbc.update("""
                    INSERT INTO findings(inspection_id, restaurant_id, criterion_id, inspection_item_id, status, base_impact,
                                         effective_impact, risk_level_code, description)
                    VALUES (?, ?, ?, ?, ?, 3, 3, 'M2', 'Lỗi')""", inspection, store, criterion, item, findingStatus);
        }
    }
}
