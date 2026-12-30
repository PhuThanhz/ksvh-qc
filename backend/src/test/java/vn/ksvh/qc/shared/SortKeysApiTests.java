package vn.ksvh.qc.shared;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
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

/** Mọi cột có nút sắp xếp trên giao diện đều phải được API chấp nhận, cả hai chiều. */
class SortKeysApiTests extends ApiTestSupport {

    @ParameterizedTest
    @CsvSource({
            "companies, code name active updatedAt",
            "org-units, code name unitType companyName checkinRadiusM active updatedAt",
            "users, username fullName email roles active lastLoginAt createdAt updatedAt",
            "job-titles, code name employeeCount active updatedAt",
            "employees, employeeCode fullName orgUnitName phone username active updatedAt",
            "criteria, code name groupName baseImpact active sortOrder updatedAt",
            "inspection-templates, code name inspectionType companyName criterionCount active updatedAt",
            "inspections, restaurantName inspectionType templateName status inspectorName date score grade",
            "findings, restaurantName status criterionName inspectorName calculatedScore deadlineDate",
            "inspection-plans, title stage inspectionKind endDate progress createdByName",
            "audit-logs, createdAt userFullName action targetType summary"
    })
    void everySortableColumnWorksBothWays(String resource, String keys) throws Exception {
        for (String key : keys.split(" ")) {
            for (String direction : List.of("asc", "desc")) {
                mvc.perform(get("/api/v1/" + resource + "?size=5&sort=" + key + "," + direction).with(admin()))
                        .andExpect(status().isOk());
            }
        }
        mvc.perform(get("/api/v1/" + resource + "?sort=khongCo,asc").with(admin())).andExpect(status().isBadRequest());
    }

    @Test
    void sortsByRelatedNamesWorkflowStatusAndScoreWithEmptyLast() throws Exception {
        long inspector = insertUser("sk_qc_" + suffix, RoleCodes.KSVH_INSPECTOR);
        long company = jdbc.queryForObject("INSERT INTO companies(code, name) VALUES (?, 'C') RETURNING id", Long.class, "SK-" + suffix);
        long template = jdbc.queryForObject("INSERT INTO inspection_templates(code, name) VALUES (?, 'T') RETURNING id", Long.class, "SKT-" + suffix);
        long group = jdbc.queryForObject("INSERT INTO criterion_groups(code, name) VALUES (?, 'G') RETURNING id", Long.class, "SKG-" + suffix);
        inspection("LOW", store(company, "C"), template, inspector, "COMPLETED", group, "FAIL", "PASS", "FAIL");
        inspection("HIGH", store(company, "A"), template, inspector, "SUBMITTED", group, "PASS", "PASS", "NA");
        inspection("NEW", store(company, "B"), template, inspector, "ASSIGNED", group);

        assertThat(codes("restaurantName,asc")).containsExactly("HIGH", "NEW", "LOW");
        assertThat(codes("status,asc")).containsExactly("NEW", "HIGH", "LOW");
        assertThat(codes("score,asc")).containsExactly("LOW", "HIGH", "NEW");
        assertThat(codes("score,desc")).containsExactly("HIGH", "LOW", "NEW");
        assertThat(codes("grade,desc")).containsExactly("HIGH", "LOW", "NEW");
    }

    private static org.springframework.test.web.servlet.request.RequestPostProcessor admin() {
        return asWithClaims(1L, PermissionCodes.ORGANIZATION_READ, PermissionCodes.USER_READ, PermissionCodes.EMPLOYEE_READ,
                PermissionCodes.CRITERIA_READ, PermissionCodes.PLAN_READ, PermissionCodes.INSPECTION_READ_ALL, PermissionCodes.SYSTEM_LOG_READ);
    }

    private List<String> codes(String sort) throws Exception {
        String body = mvc.perform(get("/api/v1/inspections?size=50&sort=" + sort).param("keyword", suffix).with(admin()))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return StreamSupport.stream(read(body).get("items").spliterator(), false)
                .map(i -> i.get("code").asString().split("-")[0]).toList();
    }

    private long store(long company, String name) {
        return jdbc.queryForObject("""
                INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m)
                VALUES (?, ?, ?, 'RESTAURANT', 10.7, 106.6, 150) RETURNING id""", Long.class,
                company, "SK" + name + "-" + suffix, name + " " + suffix);
    }

    private void inspection(String code, long store, long template, long inspector, String status, long group, String... results) {
        Timestamp submitted = results.length == 0 ? null
                : Timestamp.from(LocalDate.now(BusinessDates.ZONE).atStartOfDay(BusinessDates.ZONE).toInstant());
        long id = jdbc.queryForObject("""
                INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, status, submitted_at)
                VALUES (?, ?, ?, ?, ?, ?) RETURNING id""", Long.class, code + "-" + suffix, store, template, inspector, status, submitted);
        for (int i = 0; i < results.length; i++) {
            String criterionCode = code + i + "-" + suffix;
            long criterion = jdbc.queryForObject("INSERT INTO criteria(group_id, code, name, base_impact) VALUES (?, ?, 'TC', 3) RETURNING id",
                    Long.class, group, criterionCode);
            jdbc.update("""
                    INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, group_name, base_impact, result, sort_order)
                    VALUES (?, ?, ?, 'TC', 'G', 3, ?, ?)""", id, criterion, criterionCode, results[i], i);
        }
    }
}
