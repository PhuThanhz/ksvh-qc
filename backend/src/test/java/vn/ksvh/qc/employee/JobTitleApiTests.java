package vn.ksvh.qc.employee;

import org.junit.jupiter.api.Test;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.util.HashMap;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.matchesPattern;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Danh mục chức danh: mã tự sinh, chống trùng tên, gắn vào nhân viên, giữ chức danh gõ tay cũ. */
class JobTitleApiTests extends ApiTestSupport {

    private static final String URL = "/api/v1/job-titles";
    private static final String[] MANAGE = {PermissionCodes.EMPLOYEE_READ, PermissionCodes.EMPLOYEE_MANAGE};

    @Test
    void generatesCodeKeepsItOnUpdateAndRejectsDuplicateName() throws Exception {
        String name = "Chức danh " + suffix;
        mvc.perform(withJson(post(URL), title(name)).with(as(1L, MANAGE)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value(matchesPattern("CD-\\d{3,}")))
                .andExpect(jsonPath("$.employeeCount").value(0));
        mvc.perform(withJson(post(URL), title("Tên khác " + suffix)).with(as(1L, MANAGE)))
                .andExpect(status().isCreated());
        mvc.perform(withJson(post(URL), title("chức danh " + suffix)).with(as(1L, MANAGE)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("JOB_TITLE_TAKEN"));

        Map<String, Object> saved = jdbc.queryForMap("SELECT id, code FROM job_titles WHERE name = ?", name);
        mvc.perform(withJson(put(URL + "/" + saved.get("id")), title("Đổi tên " + suffix)).with(as(1L, MANAGE)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Đổi tên " + suffix))
                .andExpect(jsonPath("$.code").value(saved.get("code")));
    }

    @Test
    void assignedTitleShowsOnEmployeeAndCannotBeDeleted() throws Exception {
        long id = insertTitle(true);
        mvc.perform(withJson(post("/api/v1/employees"), employee(id)).with(as(1L, MANAGE)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.jobTitle").value("Chức danh " + suffix));

        mvc.perform(get("/api/v1/employees").param("jobTitleId", String.valueOf(id)).with(as(1L, MANAGE)))
                .andExpect(jsonPath("$.totalItems").value(1));
        mvc.perform(get("/api/v1/employees").param("jobTitleId", String.valueOf(id)).param("hasAccount", "true")
                        .with(as(1L, MANAGE)))
                .andExpect(jsonPath("$.totalItems").value(0));
        mvc.perform(get(URL).param("keyword", "CD-" + suffix).with(as(1L, MANAGE)))
                .andExpect(jsonPath("$.items[0].employeeCount").value(1));
        mvc.perform(delete(URL + "/" + id).with(as(1L, MANAGE)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("JOB_TITLE_IN_USE"));
    }

    @Test
    void inactiveTitleCannotBeChosen() throws Exception {
        mvc.perform(withJson(post("/api/v1/employees"), employee(insertTitle(false))).with(as(1L, MANAGE)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EMPLOYEE_INVALID_JOB_TITLE"));
    }

    @Test
    void typedTitleIsKeptUntilOneIsChosenFromCatalog() throws Exception {
        Long emp = jdbc.queryForObject("""
                INSERT INTO employees (employee_code, full_name, job_title) VALUES (?, 'Trần Thị B', 'Gõ tay') RETURNING id
                """, Long.class, "NV-" + suffix);
        mvc.perform(withJson(put("/api/v1/employees/" + emp), employee(null)).with(as(1L, MANAGE)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobTitle").value("Gõ tay"));

        mvc.perform(withJson(put("/api/v1/employees/" + emp), employee(insertTitle(true))).with(as(1L, MANAGE)))
                .andExpect(jsonPath("$.jobTitle").value("Chức danh " + suffix));
        assertThat(jdbc.queryForObject("SELECT job_title FROM employees WHERE id = ?", String.class, emp)).isNull();
    }

    @Test
    void sortsByLastUpdated() throws Exception {
        long older = insertTitle(true);
        jdbc.update("UPDATE job_titles SET updated_at = now() - interval '1 day' WHERE id = ?", older);
        Long newer = jdbc.queryForObject("INSERT INTO job_titles (code, name) VALUES (?, ?) RETURNING id",
                Long.class, "CD2-" + suffix, "Chức danh hai " + suffix);
        mvc.perform(get(URL).param("keyword", suffix).param("sort", "updatedAt,desc").with(as(1L, MANAGE)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value(newer))
                .andExpect(jsonPath("$.items[0].updatedAt").isNotEmpty())
                .andExpect(jsonPath("$.items[1].id").value(older));
    }

    @Test
    void readerCannotWrite() throws Exception {
        mvc.perform(get(URL).with(as(1L, PermissionCodes.EMPLOYEE_READ))).andExpect(status().isOk());
        mvc.perform(withJson(post(URL), title("X " + suffix)).with(as(1L, PermissionCodes.EMPLOYEE_READ)))
                .andExpect(status().isForbidden());
    }

    private long insertTitle(boolean active) {
        Long id = jdbc.queryForObject("INSERT INTO job_titles (code, name, active) VALUES (?, ?, ?) RETURNING id",
                Long.class, "CD-" + suffix, "Chức danh " + suffix, active);
        return id == null ? -1 : id;
    }

    private static Map<String, Object> title(String name) {
        Map<String, Object> m = new HashMap<>();
        m.put("name", name);
        m.put("active", true);
        return m;
    }

    private Map<String, Object> employee(Long jobTitleId) {
        Map<String, Object> m = new HashMap<>();
        m.put("employeeCode", "NV-" + suffix);
        m.put("fullName", "Trần Thị B");
        m.put("jobTitleId", jobTitleId);
        m.put("active", true);
        return m;
    }
}
