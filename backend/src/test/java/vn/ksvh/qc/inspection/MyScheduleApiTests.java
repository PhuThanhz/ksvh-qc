package vn.ksvh.qc.inspection;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import vn.ksvh.qc.inspection.dto.PlanAssignmentRequest;
import vn.ksvh.qc.inspection.dto.PlanCreateRequest;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.support.ApiTestSupport;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class MyScheduleApiTests extends ApiTestSupport {

    @Autowired
    private EntityManager em;

    private static final String[] PLAN_PERMS = {
            PermissionCodes.PLAN_READ, PermissionCodes.PLAN_CREATE, PermissionCodes.PLAN_APPROVE
    };

    private static final String[] OWN_QC_PERMS = {
            PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.INSPECTION_PERFORM
    };

    private static final String[] STORE_PERMS = {
            PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.FINDING_RESPOND
    };

    @Test
    void inspectorAndStoreManagerSeeOnlyTheirOwnSchedule() throws Exception {
        LocalDate today = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));
        long qc1 = insertUser("sch_qc1", RoleCodes.KSVH_INSPECTOR);
        long qc2 = insertUser("sch_qc2", RoleCodes.KSVH_INSPECTOR);
        long cht1 = insertUser("sch_cht1", RoleCodes.STORE_MANAGER);

        long companyId = jdbc.queryForObject(
                "INSERT INTO companies(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "SC-" + suffix, "Công ty " + suffix);
        long storeId = jdbc.queryForObject(
                "INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m, store_manager_user_id, active, created_at, updated_at) " +
                        "VALUES (?, ?, ?, 'RESTAURANT', 10.77, 106.70, 150, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, companyId, "SR-" + suffix, "Nhà hàng " + suffix, cht1);
        long groupId = jdbc.queryForObject(
                "INSERT INTO criterion_groups(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "SG-" + suffix, "Nhóm " + suffix);
        long critId = jdbc.queryForObject(
                "INSERT INTO criteria(group_id, code, name, base_impact, active, created_at, updated_at) VALUES (?, ?, ?, 3, true, NOW(), NOW()) RETURNING id",
                Long.class, groupId, "SC-" + suffix, "Tiêu chí " + suffix);
        long tplId = jdbc.queryForObject(
                "INSERT INTO inspection_templates(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "ST-" + suffix, "Mẫu " + suffix);
        jdbc.update("INSERT INTO template_criteria(template_id, criterion_id, sort_order) VALUES (?, ?, 1)", tplId, critId);

        PlanCreateRequest planReq = new PlanCreateRequest(
                "KH-SCH-" + suffix,
                "Kế hoạch kiểm tra lịch " + suffix,
                today,
                today.plusDays(10),
                "Kiểm tra lịch cá nhân",
                List.of(new PlanAssignmentRequest(storeId, qc1, tplId, today.plusDays(2)))
        );

        String created = mvc.perform(withJson(post("/api/v1/inspection-plans"), planReq).with(as(1L, PLAN_PERMS)))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        long planId = jsonMapper.readTree(created).get("id").asLong();

        mvc.perform(post("/api/v1/inspection-plans/" + planId + "/submit").with(as(1L, PLAN_PERMS)))
                .andExpect(status().isOk());
        mvc.perform(post("/api/v1/inspection-plans/" + planId + "/approve").with(as(1L, PLAN_PERMS)))
                .andExpect(status().isOk());

        // qc1 thấy lịch của mình kèm inspectionId đã sinh
        mvc.perform(get("/api/v1/inspection-plans/my-schedule")
                        .param("from", today.toString())
                        .param("to", today.plusDays(15).toString())
                        .with(as(qc1, OWN_QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].planCode").value("KH-SCH-" + suffix))
                .andExpect(jsonPath("$[0].restaurantId").value(storeId))
                .andExpect(jsonPath("$[0].inspectionId").isNumber());

        // qc2 không thấy lịch của qc1
        mvc.perform(get("/api/v1/inspection-plans/my-schedule")
                        .param("from", today.toString())
                        .param("to", today.plusDays(15).toString())
                        .with(as(qc2, OWN_QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(0));

        // CHT của storeId thấy lịch định kỳ đã duyệt tại nhà hàng mình
        mvc.perform(get("/api/v1/inspection-plans/my-schedule")
                        .param("from", today.toString())
                        .param("to", today.plusDays(15).toString())
                        .with(as(cht1, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].restaurantId").value(storeId));
    }

    @Test
    void storeManagerDoesNotSeeSurpriseInspectionBeforeItStarts() throws Exception {
        long qc = insertUser("sur_qc", RoleCodes.KSVH_INSPECTOR);
        long cht = insertUser("sur_cht", RoleCodes.STORE_MANAGER);
        long obm = insertUser("sur_obm", RoleCodes.OBM);
        long companyId = jdbc.queryForObject(
                "INSERT INTO companies(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "SUC-" + suffix, "Công ty " + suffix);
        long storeId = jdbc.queryForObject(
                "INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m, store_manager_user_id, obm_user_id, active, created_at, updated_at) " +
                        "VALUES (?, ?, ?, 'RESTAURANT', 10.77, 106.70, 150, ?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, companyId, "SUR-" + suffix, "Nhà hàng " + suffix, cht, obm);
        long tplId = jdbc.queryForObject(
                "INSERT INTO inspection_templates(code, name, active, created_at, updated_at) VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, "SUT-" + suffix, "Mẫu " + suffix);
        long id = jdbc.queryForObject(
                "INSERT INTO inspections(code, restaurant_id, inspector_id, template_id, inspection_type, inspection_mode, status, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, 'SURPRISE', 'ON_SITE', 'ASSIGNED', NOW(), NOW()) RETURNING id",
                Long.class, "SUR-INS-" + suffix, storeId, qc, tplId);

        // Chưa chấm: CHT và OBM không thấy trong danh sách, mở thẳng theo id cũng không được; Chuyên viên vẫn thấy
        for (long manager : new long[]{cht, obm}) {
            expectVisible(manager, id, false);
        }
        expectVisible(qc, id, true);

        // Huỷ trước khi chấm vẫn giữ kín (thường có phiếu thay thế)
        setStatus(id, "CANCELLED");
        expectVisible(cht, id, false);

        setStatus(id, "IN_PROGRESS");
        expectVisible(cht, id, true);

        // CHT nhà hàng khác không tải được PDF dù biết số phiếu
        long otherCht = insertUser("sur_other_cht", RoleCodes.STORE_MANAGER);
        mvc.perform(get("/api/v1/reports/inspections/" + id + "/export-pdf").with(as(otherCht, PermissionCodes.INSPECTION_READ_OWN)))
                .andExpect(status().isForbidden());

        // Gợi ý nơi nên kiểm tra đột xuất không dành cho CHT / OBM
        mvc.perform(get("/api/v1/inspections/surprise-suggestions").with(as(cht, STORE_PERMS)))
                .andExpect(status().isForbidden());
    }

    private void setStatus(long inspectionId, String status) {
        em.flush();
        jdbc.update("UPDATE inspections SET status = ? WHERE id = ?", status, inspectionId);
        em.clear();
    }

    private void expectVisible(long userId, long inspectionId, boolean visible) throws Exception {
        mvc.perform(get("/api/v1/inspections").with(as(userId, PermissionCodes.INSPECTION_READ_OWN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(visible ? 1 : 0));
        mvc.perform(get("/api/v1/reports/inspections/" + inspectionId + "/export-pdf").with(as(userId, PermissionCodes.INSPECTION_READ_OWN)))
                .andExpect(visible ? status().isOk() : status().isNotFound());
        for (String path : List.of("", "/items")) {
            mvc.perform(get("/api/v1/inspections/" + inspectionId + path).with(as(userId, PermissionCodes.INSPECTION_READ_OWN)))
                    .andExpect(visible ? status().isOk() : status().isNotFound());
        }
        mvc.perform(get("/api/v1/inspection-plans/my-schedule").with(as(userId, PermissionCodes.INSPECTION_READ_OWN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(visible ? 1 : 0));
    }
}
