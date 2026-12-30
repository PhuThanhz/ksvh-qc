package vn.ksvh.qc.inspection;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import vn.ksvh.qc.inspection.domain.AppealConclusion;
import vn.ksvh.qc.inspection.domain.AppealVerdict;
import vn.ksvh.qc.inspection.domain.FindingStatus;
import vn.ksvh.qc.inspection.domain.InspectionKind;
import vn.ksvh.qc.inspection.domain.InspectionMode;
import vn.ksvh.qc.inspection.domain.InspectionStatus;
import vn.ksvh.qc.inspection.domain.ItemResult;
import vn.ksvh.qc.inspection.domain.PlanStatus;
import vn.ksvh.qc.inspection.dto.AppealReviewRequest;
import vn.ksvh.qc.inspection.dto.AppealReviewersAddRequest;
import vn.ksvh.qc.inspection.dto.BatchFindingConfirmRequest;
import vn.ksvh.qc.inspection.dto.BatchFindingVerifyRequest;
import vn.ksvh.qc.inspection.dto.FindingAppealRequest;
import vn.ksvh.qc.inspection.dto.FindingConcludeAppealRequest;
import vn.ksvh.qc.inspection.dto.FindingSubmitRemediationRequest;
import vn.ksvh.qc.inspection.dto.FindingVerifyRequest;
import vn.ksvh.qc.inspection.dto.InspectionBatchCreateRequest;
import vn.ksvh.qc.inspection.dto.InspectionCancelRequest;
import vn.ksvh.qc.inspection.dto.InspectionCheckinRequest;
import vn.ksvh.qc.inspection.dto.InspectionCreateRequest;
import vn.ksvh.qc.inspection.dto.InspectionSubmitItemRequest;
import vn.ksvh.qc.inspection.dto.InspectionSubmitRequest;
import vn.ksvh.qc.inspection.dto.PlanAssignmentRequest;
import vn.ksvh.qc.inspection.dto.PlanCreateRequest;
import vn.ksvh.qc.inspection.service.FindingService;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.shared.util.BusinessDates;
import vn.ksvh.qc.support.ApiTestSupport;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * End-to-end integration tests for the full inspection lifecycle:
 * Plan -> Approve -> Start Inspection -> Checkin GPS -> Grade Items -> Complete ->
 * Generate Findings -> Appeal / Remediate -> Verify & Close.
 */
@org.springframework.test.context.event.RecordApplicationEvents
class InspectionExecutionFlowTests extends ApiTestSupport {

    private static final String[] PLAN_PERMS = {
            PermissionCodes.PLAN_READ, PermissionCodes.PLAN_CREATE, PermissionCodes.PLAN_APPROVE
    };

    private static final String[] QC_PERMS = {
            PermissionCodes.INSPECTION_READ_ALL, PermissionCodes.INSPECTION_PERFORM
    };

    private static final String[] OWN_QC_PERMS = {
            PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.INSPECTION_PERFORM
    };

    private static final String[] STORE_PERMS = {
            PermissionCodes.FINDING_RESPOND, PermissionCodes.FINDING_REMEDIATE
    };

    private static final String[] QA_PERMS = {
            PermissionCodes.FINDING_CONCLUDE_APPEAL, PermissionCodes.FINDING_VERIFY,
            PermissionCodes.FINDING_REVIEW_APPEAL, PermissionCodes.INSPECTION_READ_ALL
    };

    private static final LocalDate TODAY = LocalDate.now(ZoneId.of("Asia/Ho_Chi_Minh"));

    @Autowired
    private FindingService findingService;

    @Autowired
    private vn.ksvh.qc.inspection.domain.FindingOccurrenceRepository occurrenceRepository;

    @Autowired
    private Clock clock;

    @Autowired
    private org.springframework.test.context.event.ApplicationEvents applicationEvents;

    @jakarta.persistence.PersistenceContext
    private jakarta.persistence.EntityManager entityManager;

    @Test
    void completeEndToEndInspectionFlow() throws Exception {
        // 1. Setup Master Data
        long qcUser = insertUser("qc", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("cht", RoleCodes.STORE_MANAGER);
        long qaUser = insertUser("qa", RoleCodes.KSVH_MANAGER);

        long companyId = createCompany("C-" + suffix);
        long storeId = createStore(companyId, "STORE-" + suffix, 10.762622, 106.660172, 150, chtUser);
        long otherQc = insertUser("qc2", RoleCodes.KSVH_INSPECTOR);
        long otherCht = insertUser("cht2", RoleCodes.STORE_MANAGER);
        long groupId = createCriterionGroup("GRP-" + suffix);
        long c1 = createCriterion(groupId, "C1-" + suffix, 2);
        long c2 = createCriterion(groupId, "C2-" + suffix, 4);
        long cOff = createCriterion(groupId, "C3-" + suffix, 1);
        jdbc.update("UPDATE criteria SET active = false WHERE id = ?", cOff);
        // Thứ tự trong mẫu: c2 trước c1; tiêu chí đã ngưng không được đưa vào phiếu
        long templateId = createTemplate("TPL-" + suffix, List.of(c2, cOff, c1));

        // 2. Inspection Plan Creation
        PlanCreateRequest planReq = new PlanCreateRequest(
                "PLAN-" + suffix,
                "Kế hoạch tháng " + suffix,
                TODAY,
                TODAY.plusDays(7),
                "Ghi chú kiểm tra định kỳ",
                List.of(new PlanAssignmentRequest(storeId, qcUser, templateId, TODAY.plusDays(1)))
        );

        String planRes = mvc.perform(withJson(post("/api/v1/inspection-plans"), planReq).with(as(1L, PLAN_PERMS)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value(PlanStatus.DRAFT.name()))
                .andExpect(jsonPath("$.assignmentCount").value(1))
                .andReturn().getResponse().getContentAsString();

        long planId = extractId(planRes);

        // Submit plan
        mvc.perform(post("/api/v1/inspection-plans/" + planId + "/submit").with(as(1L, PLAN_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(PlanStatus.PENDING_APPROVAL.name()));

        // Bị từ chối rồi gửi lại: vòng duyệt mới chưa có người duyệt
        mvc.perform(withJson(post("/api/v1/inspection-plans/" + planId + "/reject"),
                        new vn.ksvh.qc.inspection.dto.PlanRejectRequest("Thiếu người")).with(as(2L, PLAN_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedAt").isNotEmpty());
        mvc.perform(post("/api/v1/inspection-plans/" + planId + "/submit").with(as(1L, PLAN_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.approvedAt").isEmpty())
                .andExpect(jsonPath("$.approvedByName").isEmpty());

        // Approve plan -> auto creates inspection (PER-<yyMM>-<storeCode>-01)
        String approvedPlanRes = mvc.perform(post("/api/v1/inspection-plans/" + planId + "/approve").with(as(2L, PLAN_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(PlanStatus.APPROVED.name()))
                .andExpect(jsonPath("$.assignments[0].inspectionId").isNumber())
                .andExpect(jsonPath("$.assignments[0].inspectionCode").value(org.hamcrest.Matchers.startsWith("PER-")))
                .andExpect(jsonPath("$.assignments[0].inspectionStatus").value(InspectionStatus.ASSIGNED.name()))
                .andReturn().getResponse().getContentAsString();

        long insId = jsonMapper.readTree(approvedPlanRes).get("assignments").get(0).get("inspectionId").asLong();

        // Fetch inspection items
        mvc.perform(get("/api/v1/inspections/" + insId + "/items").with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].criterionId").value(c2))
                .andExpect(jsonPath("$[1].criterionId").value(c1));

        // 4. GPS Check-in (within 150m)
        InspectionCheckinRequest checkinReq = new InspectionCheckinRequest(
                10.762620,
                106.660170
        );

        // Chuyên viên khác không được check-in / xem phiếu không giao cho mình
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/checkin"), checkinReq).with(as(otherQc, OWN_QC_PERMS)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/inspections/" + insId).with(as(otherQc, OWN_QC_PERMS)))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/inspections").with(as(otherQc, OWN_QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(0));

        String acceptPath = "/api/v1/inspections/" + insId + "/accept";
        mvc.perform(post(acceptPath).with(as(otherQc, OWN_QC_PERMS)))
                .andExpect(status().isForbidden());
        // Chưa nhận việc thì không được check-in
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/checkin"), checkinReq).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("INSPECTION_INVALID_STATE"))
                .andExpect(jsonPath("$.detail").value("Bạn cần nhận việc trước khi bắt đầu kiểm tra"));
        String acceptedResponse = mvc.perform(post(acceptPath).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.acceptedAt").isString())
                .andExpect(jsonPath("$.checkinAt").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        String acceptedAt = read(acceptedResponse).get("acceptedAt").asText();
        mvc.perform(post(acceptPath).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acceptedAt").value(acceptedAt));
        mvc.perform(get("/api/v1/inspections/my-tasks").with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].acceptedAt").value(acceptedAt));

        // Chưa check-in thì không được gửi kết quả
        InspectionSubmitRequest earlySubmit = new InspectionSubmitRequest(
                List.of(new InspectionSubmitItemRequest(c1, ItemResult.PASS, null, null),
                        new InspectionSubmitItemRequest(c2, ItemResult.PASS, null, null)), null);
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"), earlySubmit).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isConflict());

        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/checkin"), checkinReq).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(InspectionStatus.IN_PROGRESS.name()))
                .andExpect(jsonPath("$.acceptedAt").value(acceptedAt))
                .andExpect(jsonPath("$.locationStatus").value("VERIFIED"));

        // Thiếu tiêu chí → từ chối; không đạt mà không có bằng chứng → từ chối
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"),
                        new InspectionSubmitRequest(List.of(new InspectionSubmitItemRequest(c1, ItemResult.PASS, null, null)), null))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("INSPECTION_INCOMPLETE"));
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"),
                        new InspectionSubmitRequest(List.of(
                                new InspectionSubmitItemRequest(c1, ItemResult.PASS, null, null),
                                new InspectionSubmitItemRequest(c2, ItemResult.FAIL, "Có rác", null)), null))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(status().isBadRequest());

        // Ảnh bằng chứng: link ngoài, ảnh của người khác, ảnh chưa có trên kho → đều bị từ chối
        for (String bad : List.of("https://img.jpg", evidenceKey(otherQc))) {
            mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"), new InspectionSubmitRequest(List.of(
                            new InspectionSubmitItemRequest(c1, ItemResult.PASS, null, null),
                            new InspectionSubmitItemRequest(c2, ItemResult.FAIL, "Có rác", bad)), null))
                            .with(as(qcUser, QC_PERMS)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("EVIDENCE_INVALID"));
        }
        String missingKey = evidenceKey(qcUser);
        org.mockito.Mockito.when(objectStore.exists(missingKey)).thenReturn(false);
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"), new InspectionSubmitRequest(List.of(
                        new InspectionSubmitItemRequest(c1, ItemResult.PASS, null, null),
                        new InspectionSubmitItemRequest(c2, ItemResult.FAIL, "Có rác", missingKey)), null))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("EVIDENCE_INVALID"));

        // 5. Submit Inspection with Evaluations
        InspectionSubmitRequest submitReq = new InspectionSubmitRequest(
                List.of(
                        new InspectionSubmitItemRequest(c1, ItemResult.PASS, "Khu vực sạch sẽ đạt chuẩn", null),
                        new InspectionSubmitItemRequest(c2, ItemResult.FAIL, "Phát hiện rác tồn đọng sau quầy", evidenceKey(qcUser))
                ),
                "Hoàn thành kiểm tra thực tế"
        );

        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"), submitReq).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(InspectionStatus.SUBMITTED.name()))
                // Điểm tuân thủ: c1 (trọng số 2) đạt, c2 (trọng số 4) không đạt → 2 / 6 = 33,33%
                .andExpect(jsonPath("$.complianceScore").value(33.33));

        // 6. Verify Finding Generated
        String findingsJson = mvc.perform(get("/api/v1/findings").param("inspectionId", String.valueOf(insId)).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andReturn().getResponse().getContentAsString();

        long findingId = jsonMapper.readTree(findingsJson).get("items").get(0).get("id").asLong();

        // Phiếu đã gửi không huỷ được
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/cancel"), new InspectionCancelRequest("Huỷ thử"))
                        .with(as(qaUser, PermissionCodes.INSPECTION_CANCEL)))
                .andExpect(status().isConflict());

        // CHT của nhà hàng khác không được khiếu nại / xác nhận
        mvc.perform(post("/api/v1/findings/" + findingId + "/confirm").with(as(otherCht, STORE_PERMS)))
                .andExpect(status().isForbidden());

        // Chuyên viên khác được giao phiếu tại cùng nhà hàng thấy lỗi tồn đọng này; chưa được giao thì không.
        long nextInspector = insertUser("qc_next", RoleCodes.KSVH_INSPECTOR);
        mvc.perform(get("/api/v1/findings/" + findingId).with(as(nextInspector, OWN_QC_PERMS))).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/inspections/" + insId + "/prior-findings").with(as(nextInspector, OWN_QC_PERMS))).andExpect(status().isForbidden());
        long nextIns = jdbc.queryForObject("""
                INSERT INTO inspections(code, restaurant_id, inspector_id, inspection_type, status)
                VALUES (?, ?, ?, 'SURPRISE', 'ASSIGNED') RETURNING id""", Long.class, "NEXT-" + suffix, storeId, nextInspector);
        mvc.perform(get("/api/v1/inspections/" + nextIns + "/prior-findings").with(as(nextInspector, OWN_QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(findingId));
        mvc.perform(get("/api/v1/findings/" + findingId).with(as(nextInspector, OWN_QC_PERMS))).andExpect(status().isOk());
        // Phiếu đang xem không tự liệt kê lỗi của chính nó; thấy được không có nghĩa là nghiệm thu được.
        mvc.perform(get("/api/v1/inspections/" + insId + "/prior-findings").with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        jdbc.update("DELETE FROM inspections WHERE id = ?", nextIns);

        // 7. Finding Appeal Flow (Multi-reviewer with disagreement -> meeting -> conclude)
        FindingAppealRequest appealReq = new FindingAppealRequest(
                "Lỗi này do bên nhà thầu vệ sinh chưa đến giờ làm việc",
                evidenceKey(chtUser)
        );
        long obmUser = insertUser("obm", RoleCodes.OBM);
        long leadUser = insertUser("lead", RoleCodes.KSVH_LEAD);
        setDefaultPanel(storeId, findingId, obmUser, leadUser);
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/appeal"), appealReq).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.APPEALED.name()))
                .andExpect(jsonPath("$.appealReviews.length()").value(2));

        // OBM votes FINDING_INVALID
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/appeal-reviews"),
                        new AppealReviewRequest(AppealVerdict.FINDING_INVALID, "Cần xem xét trách nhiệm nhà thầu"))
                        .with(as(obmUser, QA_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.APPEALED.name()));

        // Trưởng nhóm votes FINDING_VALID -> disagreement triggers APPEAL_MEETING
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/appeal-reviews"),
                        new AppealReviewRequest(AppealVerdict.FINDING_VALID, "Lỗi thuộc trách nhiệm ca trực"))
                        .with(as(leadUser, QA_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.APPEAL_MEETING.name()));

        // Kết luận họp bắt buộc có nội dung biên bản
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/conclude-appeal"),
                        new FindingConcludeAppealRequest(AppealConclusion.UPHELD, "  ")).with(as(qaUser, QA_PERMS)))
                .andExpect(status().isBadRequest());

        // QA concludes appeal: UPHELD (giữ lỗi -> CONFIRMED)
        FindingConcludeAppealRequest concludeReq = new FindingConcludeAppealRequest(
                AppealConclusion.UPHELD,
                "Biên bản họp: Thống nhất giữ lỗi vi phạm vệ sinh"
        );
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/conclude-appeal"), concludeReq).with(as(qaUser, QA_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.CONFIRMED.name()))
                .andExpect(jsonPath("$.appealConclusion").value(AppealConclusion.UPHELD.name()));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM finding_occurrences WHERE finding_id = ? AND source = 'APPEAL_UPHELD'",
                Integer.class, findingId)).isEqualTo(1);

        // 8. Remediation Flow
        // Lỗi đã xác nhận → Cửa hàng trưởng đánh dấu đã khắc phục ngay, không cần lập kế hoạch trước.
        // Thiếu bằng chứng → từ chối
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/submit-remediation"),
                        new FindingSubmitRemediationRequest("", "Đã bổ sung checklist", null, null)).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isBadRequest());

        // Store submits remediation proof
        FindingSubmitRemediationRequest submitRemReq = new FindingSubmitRemediationRequest(
                evidenceKey(chtUser),
                "  Đã bổ sung checklist kiểm tra khu vực sau quầy  ", "Thiếu người trực", "Phân ca trực"
        );
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/submit-remediation"), submitRemReq).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.PENDING_VERIFICATION.name()))
                .andExpect(jsonPath("$.remediationNote").value("Đã bổ sung checklist kiểm tra khu vực sau quầy"));
        // Đã nộp rồi thì không nộp lại được
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/submit-remediation"), submitRemReq).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isConflict());

        // 9. Verification & Closure
        FindingVerifyRequest verifyReq = new FindingVerifyRequest(
                true,
                "Đã kiểm tra lại qua ảnh chụp và checklist, đạt chuẩn"
        );
        // Chuyên viên không phụ trách phiếu không được nghiệm thu
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/verify"), verifyReq)
                        .with(as(otherQc, PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.FINDING_VERIFY)))
                .andExpect(status().isForbidden());
        mvc.perform(withJson(post("/api/v1/findings/" + findingId + "/verify"), verifyReq)
                        .with(as(qcUser, PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.FINDING_VERIFY)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.CLOSED.name()))
                // Không còn sự kiện REMEDIATION_PLANNED (đã bỏ bước lập kế hoạch khắc phục)
                .andExpect(jsonPath("$.history.length()").value(8));

        // Mọi lỗi đã đóng → phiếu hoàn thành
        mvc.perform(get("/api/v1/inspections/" + insId).with(as(qcUser, QC_PERMS)))
                .andExpect(jsonPath("$.status").value(InspectionStatus.COMPLETED.name()));
    }

    @Test
    void onlyPlannerCanCreateSingleAndBatchInspections() throws Exception {
        long inspector = insertUser("qc_create", RoleCodes.KSVH_INSPECTOR);
        long planner = insertUser("lead_create", RoleCodes.KSVH_LEAD);
        long storeManager = insertUser("cht_create", RoleCodes.STORE_MANAGER);
        long store = createStore(createCompany("CP-" + suffix), "SP-" + suffix, 10.76, 106.66, 150, storeManager);
        long group = createCriterionGroup("GP-" + suffix);
        createCriterion(group, "CP1-" + suffix, 2);
        String singlePath = "/api/v1/inspections";
        String batchPath = singlePath + "/batch";
        var single = new InspectionCreateRequest("DX-" + suffix, null, store, null, inspector,
                InspectionKind.SURPRISE, InspectionMode.ON_SITE, List.of(group), null);
        var batch = new InspectionBatchCreateRequest("DX-B-" + suffix, null, List.of(store), null, inspector,
                InspectionKind.SURPRISE, InspectionMode.ON_SITE, List.of(group), null);

        mvc.perform(withJson(post(singlePath), single).with(as(inspector, OWN_QC_PERMS)))
                .andExpect(status().isForbidden());
        mvc.perform(withJson(post(batchPath), batch).with(as(inspector, OWN_QC_PERMS)))
                .andExpect(status().isForbidden());

        mvc.perform(withJson(post(singlePath), single).with(asPlanner(planner)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.inspectorId").value(inspector));
        mvc.perform(withJson(post(batchPath), batch).with(asPlanner(planner)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].inspectorId").value(inspector));
    }

    @Test
    void surpriseInspectionUsesTopicGroupsAndOnlyRecordsLocation() throws Exception {
        long qcUser = insertUser("qcs", RoleCodes.KSVH_INSPECTOR);
        long planner = insertUser("leads", RoleCodes.KSVH_LEAD);
        long chtUser = insertUser("chts", RoleCodes.STORE_MANAGER);
        long companyId = createCompany("CS-" + suffix);
        long storeId = createStore(companyId, "SS-" + suffix, 10.762622, 106.660172, 100, chtUser);
        long noGpsStore = jdbc.queryForObject("INSERT INTO org_units(company_id, code, name, unit_type) VALUES (?, ?, 'Không GPS', 'RESTAURANT') RETURNING id",
                Long.class, companyId, "SN-" + suffix);
        long inventory = createCriterionGroup("TK-" + suffix);
        long other = createCriterionGroup("VS-" + suffix);
        long k1 = createCriterion(inventory, "TK1-" + suffix, 5);
        long k2 = createCriterion(inventory, "TK2-" + suffix, 3);
        createCriterion(other, "VS1-" + suffix, 1);
        long templateId = createTemplate("TPS-" + suffix, List.of(k1));

        // Đột xuất phải có chuyên đề; định kỳ không được làm từ xa
        mvc.perform(withJson(post("/api/v1/inspections"), new InspectionCreateRequest("SX0-" + suffix, null, storeId, null, qcUser,
                        InspectionKind.SURPRISE, InspectionMode.ON_SITE, List.of(), null)).with(asPlanner(planner)))
                .andExpect(status().isBadRequest());
        mvc.perform(withJson(post("/api/v1/inspections"), new InspectionCreateRequest("PX0-" + suffix, null, storeId, templateId, qcUser,
                        InspectionKind.PERIODIC, InspectionMode.REMOTE, null, null)).with(asPlanner(planner)))
                .andExpect(status().isBadRequest());

        // Chuyên đề tồn kho: chỉ 2 tiêu chí của nhóm, không lấy nhóm khác
        String res = mvc.perform(withJson(post("/api/v1/inspections"), new InspectionCreateRequest("SX1-" + suffix, null, storeId, null, qcUser,
                        InspectionKind.SURPRISE, InspectionMode.ON_SITE, List.of(inventory), null)).with(asPlanner(planner)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.inspectionType").value("SURPRISE"))
                .andExpect(jsonPath("$.totalCriteria").value(2))
                .andExpect(jsonPath("$.topicNames[0]").value("Nhóm TK-" + suffix))
                .andReturn().getResponse().getContentAsString();
        long onSite = extractId(res);

        // Ngoài bán kính: vẫn cho bắt đầu, chỉ ghi nhận
        acceptInspection(onSite, qcUser);
        mvc.perform(withJson(post("/api/v1/inspections/" + onSite + "/checkin"), new InspectionCheckinRequest(10.80, 106.70))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.locationStatus").value("OUTSIDE_RADIUS"));

        // Nhà hàng chưa khai toạ độ, thiết bị không có GPS → chưa xác minh vị trí
        long unverified = extractId(mvc.perform(withJson(post("/api/v1/inspections"), new InspectionCreateRequest("SX2-" + suffix, null, noGpsStore,
                        null, qcUser, InspectionKind.SURPRISE, InspectionMode.ON_SITE, List.of(inventory), null)).with(asPlanner(planner)))
                .andReturn().getResponse().getContentAsString());
        acceptInspection(unverified, qcUser);
        mvc.perform(withJson(post("/api/v1/inspections/" + unverified + "/checkin"), new InspectionCheckinRequest(null, null))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(jsonPath("$.locationStatus").value("UNVERIFIED"));

        // Từ xa
        long remote = extractId(mvc.perform(withJson(post("/api/v1/inspections"), new InspectionCreateRequest("SX3-" + suffix, null, storeId,
                        null, qcUser, InspectionKind.SURPRISE, InspectionMode.REMOTE, List.of(inventory), null)).with(asPlanner(planner)))
                .andReturn().getResponse().getContentAsString());
        acceptInspection(remote, qcUser);
        mvc.perform(withJson(post("/api/v1/inspections/" + remote + "/checkin"), new InspectionCheckinRequest(10.80, 106.70))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(jsonPath("$.locationStatus").value("REMOTE"))
                .andExpect(jsonPath("$.checkinLat").doesNotExist())
                .andExpect(jsonPath("$.checkinLng").doesNotExist());
    }

    @Test
    void inspectionWithoutFindingsWaitsForStoreManagerAcknowledgement() throws Exception {
        long qcUser = insertUser("qca", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("chta", RoleCodes.STORE_MANAGER);
        long otherCht = insertUser("chtb", RoleCodes.STORE_MANAGER);
        long storeId = createStore(createCompany("CA-" + suffix), "SA-" + suffix, 10.762622, 106.660172, 150, chtUser);
        long crit = createCriterion(createCriterionGroup("GA-" + suffix), "CA1-" + suffix, 2);
        long templateId = createTemplate("TPA-" + suffix, List.of(crit));

        long insId = createApprovedPlanWithAssignment(storeId, qcUser, templateId, TODAY);
        acceptInspection(insId, qcUser);
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/checkin"), new InspectionCheckinRequest(10.762620, 106.660170))
                .with(as(qcUser, QC_PERMS))).andExpect(status().isOk());

        // Không có lỗi → chờ CHT xác nhận đã xem, chưa hoàn thành
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"), new InspectionSubmitRequest(List.of(
                        new InspectionSubmitItemRequest(crit, ItemResult.PASS, null, null)), null))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(InspectionStatus.AWAITING_ACK.name()))
                .andExpect(jsonPath("$.completedAt").doesNotExist());

        // CHT nhà hàng khác / Chuyên viên không xác nhận được
        mvc.perform(post("/api/v1/inspections/" + insId + "/acknowledge").with(as(otherCht, STORE_PERMS)))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/inspections/" + insId + "/acknowledge").with(as(qcUser, QC_PERMS)))
                .andExpect(status().isForbidden());

        mvc.perform(post("/api/v1/inspections/" + insId + "/acknowledge").with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(InspectionStatus.COMPLETED.name()))
                .andExpect(jsonPath("$.acknowledgedAt").exists());
        assertThat(jdbc.queryForObject("SELECT acknowledged_by FROM inspections WHERE id = ?", Long.class, insId)).isEqualTo(chtUser);

        // Xác nhận lần nữa → không hợp lệ
        mvc.perform(post("/api/v1/inspections/" + insId + "/acknowledge").with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isConflict());
    }

    /**
     * Chuyên viên nộp biên bản → CHT (và OBM) của đúng nhà hàng đó nhận thông báo, bấm vào mở được trên /qc,
     * và mỗi lần nộp đều đẩy push/email riêng (kể cả 2 biên bản liên tiếp trong 1 giờ).
     */
    @Test
    void storeManagerOfThatRestaurantIsNotifiedOnEverySubmission() throws Exception {
        long qcUser = insertUser("qcn", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("chtn", RoleCodes.STORE_MANAGER);
        long otherCht = insertUser("chtn2", RoleCodes.STORE_MANAGER);
        long obmUser = insertUser("obmn", RoleCodes.OBM);
        long store1 = createStore(createCompany("CN-" + suffix), "SN1-" + suffix, 10.762622, 106.660172, 150, chtUser);
        long store2 = createStore(createCompany("CN2-" + suffix), "SN2-" + suffix, 10.762622, 106.660172, 150, chtUser);
        createStore(createCompany("CN3-" + suffix), "SN3-" + suffix, 10.762622, 106.660172, 150, otherCht);
        jdbc.update("UPDATE org_units SET obm_user_id = ? WHERE id IN (?, ?)", obmUser, store1, store2);
        long crit = createCriterion(createCriterionGroup("GN-" + suffix), "CN1-" + suffix, 2);
        long templateId = createTemplate("TPN-" + suffix, List.of(crit));

        long ins1 = createApprovedPlanWithAssignment(store1, qcUser, templateId, TODAY);
        long ins2 = createApprovedPlanWithAssignment(store2, qcUser, templateId, TODAY);
        for (long id : List.of(ins1, ins2)) {
            acceptInspection(id, qcUser);
            mvc.perform(withJson(post("/api/v1/inspections/" + id + "/checkin"), new InspectionCheckinRequest(10.762620, 106.660170))
                    .with(as(qcUser, QC_PERMS))).andExpect(status().isOk());
        }
        // Biên bản 1: đạt; biên bản 2: 1 lỗi
        mvc.perform(withJson(post("/api/v1/inspections/" + ins1 + "/submit"), new InspectionSubmitRequest(List.of(
                new InspectionSubmitItemRequest(crit, ItemResult.PASS, null, null)), null)).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/inspections/" + ins2 + "/submit"), new InspectionSubmitRequest(List.of(
                new InspectionSubmitItemRequest(crit, ItemResult.FAIL, "Bẩn", evidenceKey(qcUser))), null)).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk());

        var cht = jdbc.queryForList("SELECT title, link FROM notifications WHERE user_id = ? AND type = 'INSPECTION_SUBMITTED' ORDER BY id", chtUser);
        var obm = jdbc.queryForList("SELECT title, link FROM notifications WHERE user_id = ? AND type = 'INSPECTION_SUBMITTED' ORDER BY id", obmUser);

        // CHT nhà hàng khác không nhận gì
        assertThat(jdbc.queryForObject("SELECT count(*) FROM notifications WHERE user_id = ?", Integer.class, otherCht)).isZero();
        // Mỗi biên bản một thông báo riêng, tiêu đề đúng kết quả; CHT/OBM không vào được /admin → link /qc
        for (var list : List.of(cht, obm)) {
            assertThat(list).extracting(n -> n.get("title").toString())
                    .containsExactly("Phiếu kiểm tra đạt chuẩn (không có lỗi)", "Biên bản kiểm tra ghi nhận 1 lỗi vi phạm");
            assertThat(list).extracting(n -> n.get("link").toString()).containsExactly("/qc", "/qc?tab=findings");
        }
    }

    @Test
    void overdueRemediationAddsOneOccurrencePerRoundAndOpensNewRound() throws Exception {
        long qcUser = insertUser("qco", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("chto", RoleCodes.STORE_MANAGER);
        long storeId = createStore(createCompany("CO-" + suffix), "SO-" + suffix, 10.762622, 106.660172, 150, chtUser);
        long crit = createCriterion(createCriterionGroup("GO-" + suffix), "CO1-" + suffix, 3);
        long templateId = createTemplate("TPO-" + suffix, List.of(crit));

        long insId = createApprovedPlanWithAssignment(storeId, qcUser, templateId, TODAY);
        acceptInspection(insId, qcUser);
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/checkin"), new InspectionCheckinRequest(10.762620, 106.660170))
                .with(as(qcUser, QC_PERMS))).andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"), new InspectionSubmitRequest(List.of(
                        new InspectionSubmitItemRequest(crit, ItemResult.FAIL, "Bẩn", evidenceKey(qcUser))), null))
                .with(as(qcUser, QC_PERMS))).andExpect(status().isOk());
        long findingId = jsonMapper.readTree(mvc.perform(get("/api/v1/findings").param("inspectionId", String.valueOf(insId))
                        .with(as(qcUser, QC_PERMS))).andReturn().getResponse().getContentAsString())
                .get("items").get(0).get("id").asLong();
        mvc.perform(post("/api/v1/findings/" + findingId + "/confirm").with(as(chtUser, STORE_PERMS))).andExpect(status().isOk());

        // Lùi hạn về hôm qua → quá hạn
        jdbc.update("UPDATE findings SET deadline_date = ? WHERE id = ?", java.sql.Date.valueOf(TODAY.minusDays(1)), findingId);
        Integer before = jdbc.queryForObject("SELECT count(*) FROM finding_occurrences WHERE finding_id = ?", Integer.class, findingId);

        entityManager.clear();
        assertThat(findingService.markOverdueFindings()).isGreaterThanOrEqualTo(1);
        assertThat(countFindingNotices(chtUser, "FINDING_OVERDUE")).isZero();

        // Vòng mới có hạn ngay ngày mai: buổi sáng chỉ báo quá hạn kèm hạn mới, không nhắc thêm "đến hạn ngày mai"
        LocalDate tomorrow = TODAY.plusDays(1);
        jdbc.update("UPDATE findings SET deadline_date = ? WHERE id = ?", java.sql.Date.valueOf(tomorrow), findingId);
        entityManager.clear();
        runMorningReminders();
        assertThat(countFindingNotices(chtUser, "FINDING_REMINDER_DUE")).isZero();
        assertThat(jdbc.queryForObject("SELECT body FROM notifications WHERE user_id = ? AND type = 'FINDING_OVERDUE'",
                String.class, chtUser))
                .contains("Hạn khắc phục mới: " + java.time.format.DateTimeFormatter.ofPattern("dd/MM/yyyy").format(tomorrow));
        assertThat(applicationEvents.stream(vn.ksvh.qc.inspection.api.event.RemediationDigestEvent.class)
                .flatMap(event -> event.restaurants().stream()))
                .anyMatch(row -> row.restaurantName().equals("Cửa hàng SO-" + suffix)
                        && row.overdue() == 1 && row.dueTomorrow() == 0);

        applicationEvents.clear();
        jdbc.update("UPDATE inspections SET submitted_at = NULL, inspection_type = 'SURPRISE' WHERE id = ?", insId);
        runMorningReminders();
        assertThat(applicationEvents.stream(vn.ksvh.qc.inspection.api.event.RemediationDigestEvent.class)
                .flatMap(event -> event.restaurants().stream()))
                .noneMatch(row -> row.restaurantName().equals("Cửa hàng SO-" + suffix));
        assertThat(countFindingNotices(chtUser, "FINDING_OVERDUE")).isEqualTo(1);

        assertThat(jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, findingId))
                .isEqualTo(FindingStatus.CONFIRMED.name());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM finding_occurrences WHERE finding_id = ? AND source = 'OVERDUE'",
                Integer.class, findingId)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT deadline_date FROM findings WHERE id = ?", java.sql.Date.class, findingId)
                .toLocalDate()).isAfter(TODAY);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM finding_events WHERE finding_id = ? AND action = 'OVERDUE' AND actor_id IS NULL",
                Integer.class, findingId)).isEqualTo(1);

        // Chạy lại cùng ngày: hạn mới ở tương lai nên không +1 lần nữa
        findingService.markOverdueFindings();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM finding_occurrences WHERE finding_id = ?", Integer.class, findingId))
                .isEqualTo(before + 1);

        // Quá hạn từ hôm trước, hạn mới là ngày mai → vẫn được nhắc bình thường
        jdbc.update("UPDATE finding_events SET created_at = created_at - interval '1 day' WHERE finding_id = ? AND action = 'OVERDUE'", findingId);
        jdbc.update("UPDATE inspections SET submitted_at = now() WHERE id = ?", insId);
        applicationEvents.clear();
        entityManager.clear();
        runMorningReminders();
        assertThat(countFindingNotices(chtUser, "FINDING_REMINDER_DUE")).isEqualTo(1);
        assertThat(applicationEvents.stream(vn.ksvh.qc.inspection.api.event.RemediationDigestEvent.class)
                .flatMap(event -> event.restaurants().stream()))
                .anyMatch(row -> row.restaurantName().equals("Cửa hàng SO-" + suffix)
                        && row.overdue() == 0 && row.dueTomorrow() == 1);
    }

    @Test
    void morningResponseReminderGroupsOpenFindingsAfter24Hours() throws Exception {
        long qcUser = insertUser("qc_morning", RoleCodes.KSVH_INSPECTOR);
        long manager = insertUser("cht_morning", RoleCodes.STORE_MANAGER);
        long store = createStore(createCompany("CRM-" + suffix), "SRM-" + suffix, 10.76, 106.66, 150, manager);
        long group = createCriterionGroup("GRM-" + suffix);
        long first = createCriterion(group, "RM1-" + suffix, 2);
        long second = createCriterion(group, "RM2-" + suffix, 2);
        long template = createTemplate("TRM-" + suffix, List.of(first, second));
        long inspection = createApprovedPlanWithAssignment(store, qcUser, template, TODAY);
        acceptInspection(inspection, qcUser);
        mvc.perform(withJson(post("/api/v1/inspections/" + inspection + "/checkin"),
                        new InspectionCheckinRequest(10.76, 106.66)).with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/inspections/" + inspection + "/submit"), new InspectionSubmitRequest(List.of(
                        new InspectionSubmitItemRequest(first, ItemResult.FAIL, "Bẩn", evidenceKey(qcUser)),
                        new InspectionSubmitItemRequest(second, ItemResult.FAIL, "Bẩn", evidenceKey(qcUser))), null))
                        .with(as(qcUser, QC_PERMS)))
                .andExpect(status().isOk());

        jdbc.update("UPDATE inspections SET submitted_at = now() - interval '23 hours' WHERE id = ?", inspection);
        runMorningReminders();
        assertThat(countFindingNotices(manager, "FINDING_RESPONSE_REMINDER")).isZero();

        jdbc.update("UPDATE inspections SET submitted_at = now() - interval '24 hours' WHERE id = ?", inspection);
        jdbc.update("UPDATE org_units SET store_manager_user_id = NULL WHERE id = ?", store);
        runMorningReminders();
        assertThat(countFindingNotices(manager, "FINDING_RESPONSE_REMINDER")).isZero();

        jdbc.update("UPDATE org_units SET store_manager_user_id = ? WHERE id = ?", manager, store);
        runMorningReminders();
        var reminders = jdbc.queryForList("""
                SELECT body, link FROM notifications WHERE user_id = ? AND type = 'FINDING_RESPONSE_REMINDER'
                """, manager);
        assertThat(reminders).hasSize(1);
        assertThat(reminders.getFirst().get("body")).asString().contains("2 lỗi");
        assertThat(reminders.getFirst().get("link")).isEqualTo("/qc?tab=findings");

        runMorningReminders();
        assertThat(countFindingNotices(manager, "FINDING_RESPONSE_REMINDER")).isEqualTo(1);

        jdbc.update("DELETE FROM finding_response_reminders WHERE restaurant_id = ?", store);
        jdbc.update("UPDATE findings SET status = 'CONFIRMED' WHERE inspection_id = ? AND criterion_id = ?", inspection, first);
        jdbc.update("UPDATE findings SET status = 'APPEALED' WHERE inspection_id = ? AND criterion_id = ?", inspection, second);
        runMorningReminders();
        assertThat(jdbc.queryForList("""
                SELECT body, link FROM notifications WHERE user_id = ? AND type = 'FINDING_RESPONSE_REMINDER'
                """, manager)).isEqualTo(reminders);
    }

    private void runMorningReminders() {
        entityManager.clear();
        org.springframework.test.util.ReflectionTestUtils.invokeMethod(context.getBean("findingReminderJob"), "run");
        entityManager.flush();
    }

    private int countFindingNotices(long userId, String type) {
        return jdbc.queryForObject("SELECT count(*) FROM notifications WHERE user_id = ? AND type = ?",
                Integer.class, userId, type);
    }

    @Test
    void planAssignmentValidationAndPeriodicPlanRequirement() throws Exception {
        long qcUser = insertUser("qc_val", RoleCodes.KSVH_INSPECTOR);
        long planner = insertUser("lead_val", RoleCodes.KSVH_LEAD);
        long chtUser = insertUser("cht_val", RoleCodes.STORE_MANAGER);
        long storeId1 = createStore(createCompany("CV1-" + suffix), "SV1-" + suffix, 10.76, 106.66, 150, chtUser);
        long storeId2 = createStore(createCompany("CV2-" + suffix), "SV2-" + suffix, 10.76, 106.66, 150, chtUser);
        long crit = createCriterion(createCriterionGroup("GV-" + suffix), "CV-" + suffix, 2);
        long templateId = createTemplate("TPV-" + suffix, List.of(crit));

        // 1. Tạo phiếu PERIODIC không có planId -> 400
        mvc.perform(withJson(post("/api/v1/inspections"), new InspectionCreateRequest("PER-NOPLAN", null, storeId1,
                        templateId, qcUser, InspectionKind.PERIODIC, null, null, null)).with(asPlanner(planner)))
                .andExpect(status().isBadRequest());

        // 2. Gửi duyệt kế hoạch rỗng (0 phân công) -> 400
        PlanCreateRequest emptyPlan = new PlanCreateRequest("PL-EMPTY-" + suffix, "Kế hoạch rỗng", TODAY, TODAY.plusDays(7), null, List.of());
        long emptyPlanId = extractId(mvc.perform(withJson(post("/api/v1/inspection-plans"), emptyPlan).with(as(1L, PLAN_PERMS)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        mvc.perform(post("/api/v1/inspection-plans/" + emptyPlanId + "/submit").with(as(1L, PLAN_PERMS)))
                .andExpect(status().isBadRequest());

        // 3. Trùng nhà hàng trong cùng một kế hoạch -> 400
        PlanCreateRequest duplicateStorePlan = new PlanCreateRequest("PL-DUP-" + suffix, "Kế hoạch trùng", TODAY, TODAY.plusDays(7), null,
                List.of(
                        new PlanAssignmentRequest(storeId1, qcUser, templateId, TODAY.plusDays(1)),
                        new PlanAssignmentRequest(storeId1, qcUser, templateId, TODAY.plusDays(2))
                ));
        mvc.perform(withJson(post("/api/v1/inspection-plans"), duplicateStorePlan).with(as(1L, PLAN_PERMS)))
                .andExpect(status().isBadRequest());

        // 4. Ngày phân công ngoài khoảng [startDate, endDate] -> 400
        PlanCreateRequest outOfRangePlan = new PlanCreateRequest("PL-OOR-" + suffix, "Kế hoạch lệch ngày", TODAY, TODAY.plusDays(3), null,
                List.of(
                        new PlanAssignmentRequest(storeId1, qcUser, templateId, TODAY.plusDays(10))
                ));
        mvc.perform(withJson(post("/api/v1/inspection-plans"), outOfRangePlan).with(as(1L, PLAN_PERMS)))
                .andExpect(status().isBadRequest());

        // 5. Chuyên viên không có vai trò KSVH_INSPECTOR -> 400
        PlanCreateRequest invalidInspectorPlan = new PlanCreateRequest("PL-BADQC-" + suffix, "Kế hoạch sai chuyên viên", TODAY, TODAY.plusDays(7), null,
                List.of(
                        new PlanAssignmentRequest(storeId1, chtUser, templateId, TODAY.plusDays(1))
                ));
        mvc.perform(withJson(post("/api/v1/inspection-plans"), invalidInspectorPlan).with(as(1L, PLAN_PERMS)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void multiReviewerAppealLifecycleAndValidation() throws Exception {
        long inspector = insertUser("qc_app", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("cht_app", RoleCodes.STORE_MANAGER);
        long revLead = insertUser("lead_app", RoleCodes.KSVH_LEAD);
        long revQc = insertUser("qc2_app", RoleCodes.KSVH_INSPECTOR);
        long revManager = insertUser("mgr_app", RoleCodes.KSVH_MANAGER);
        long revObm = insertUser("obm_app", RoleCodes.OBM);
        long otherUser = insertUser("oth_app", RoleCodes.STORE_MANAGER);

        long companyId = createCompany("CAPP-" + suffix);
        long storeId = jdbc.queryForObject(
                "INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m, store_manager_user_id, obm_user_id, active, created_at, updated_at) " +
                        "VALUES (?, ?, ?, 'RESTAURANT', ?, ?, ?, ?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, companyId, "SAPP-" + suffix, "Cửa hàng SAPP " + suffix, 10.76, 106.66, 150, chtUser, revObm);

        long crit1 = createCriterion(createCriterionGroup("GAPP1-" + suffix), "CAPP1-" + suffix, 3);
        long crit2 = createCriterion(createCriterionGroup("GAPP2-" + suffix), "CAPP2-" + suffix, 4);
        long templateId = createTemplate("TPAPP-" + suffix, List.of(crit1, crit2));

        long insId = createApprovedPlanWithAssignment(storeId, inspector, templateId, TODAY);

        // Checkin & chấm FAIL cả 2 tiêu chí
        acceptInspection(insId, inspector);
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/checkin"), new InspectionCheckinRequest(10.76, 106.66))
                .with(as(inspector, QC_PERMS))).andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"), new InspectionSubmitRequest(List.of(
                        new InspectionSubmitItemRequest(crit1, ItemResult.FAIL, "Lỗi 1", evidenceKey(inspector)),
                        new InspectionSubmitItemRequest(crit2, ItemResult.FAIL, "Lỗi 2", evidenceKey(inspector))), null))
                .with(as(inspector, QC_PERMS))).andExpect(status().isOk());

        String findingsJson = mvc.perform(get("/api/v1/findings").param("inspectionId", String.valueOf(insId))
                .with(as(inspector, QC_PERMS))).andReturn().getResponse().getContentAsString();
        long f1 = -1;
        long f2 = -1;
        for (tools.jackson.databind.JsonNode item : jsonMapper.readTree(findingsJson).get("items")) {
            if (item.get("criterionId").asLong() == crit1) {
                f1 = item.get("id").asLong();
            } else if (item.get("criterionId").asLong() == crit2) {
                f2 = item.get("id").asLong();
            }
        }
        assertThat(f1).isPositive();
        assertThat(f2).isPositive();

        FindingAppealRequest appealReq = new FindingAppealRequest("Khiếu nại", null);
        String[] assignPerms = {PermissionCodes.INSPECTION_READ_ALL, PermissionCodes.FINDING_ASSIGN_REVIEWERS};

        // 1. Nhà hàng chưa có OBM → chưa gửi được, lỗi giữ nguyên OPEN
        entityManager.flush();
        jdbc.update("UPDATE org_units SET obm_user_id = NULL WHERE id = ?", storeId);
        entityManager.clear();
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal"), appealReq).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, f1)).isEqualTo("OPEN");
        setDefaultPanel(storeId, f1, revObm, revLead);

        // 2. CHT xem trước đúng OBM và Trưởng nhóm lập kế hoạch; người khác không xem được
        mvc.perform(get("/api/v1/findings/" + f1 + "/appeal-panel").with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(revObm))
                .andExpect(jsonPath("$[1].id").value(revLead));
        mvc.perform(get("/api/v1/findings/" + f1 + "/appeal-panel").with(as(otherUser, STORE_PERMS)))
                .andExpect(status().isForbidden());
        // Chưa khiếu nại thì chưa mời thêm được
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviewers"), new AppealReviewersAddRequest(List.of(revQc)))
                .with(asWithClaims(revLead, assignPerms))).andExpect(status().isConflict());

        // 3. Gửi khiếu nại: hệ thống tự chọn OBM + Trưởng nhóm
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal"), appealReq).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.APPEALED.name()))
                .andExpect(jsonPath("$.appealReviews.length()").value(2));

        // 3.1 Ứng viên mời thêm: không có người chấm, CHT khác, người đã trong hội đồng
        String candidatesJson = mvc.perform(get("/api/v1/findings/" + f1 + "/candidate-reviewers")
                .with(asWithClaims(revLead, assignPerms))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        List<Long> candIds = new ArrayList<>();
        jsonMapper.readTree(candidatesJson).forEach(n -> candIds.add(n.get("id").asLong()));
        assertThat(candIds).contains(revQc, revManager).doesNotContain(inspector, chtUser, otherUser, revLead, revObm);

        // 3.2 CHT không có quyền mời; người chấm và người đã có trong hội đồng bị từ chối; tối đa 5 người
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviewers"), new AppealReviewersAddRequest(List.of(revQc)))
                .with(as(chtUser, STORE_PERMS))).andExpect(status().isForbidden());
        for (List<Long> invalid : List.of(List.of(inspector), List.of(revObm), List.of(revQc, revLead), List.<Long>of(),
                List.of(revQc, revManager, insertUser("x1", RoleCodes.KSVH_INSPECTOR), insertUser("x2", RoleCodes.KSVH_INSPECTOR)))) {
            mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviewers"), new AppealReviewersAddRequest(invalid))
                    .with(asWithClaims(revLead, assignPerms))).andExpect(status().isBadRequest());
        }

        // 3.2b Khiếu nại cũ chưa có ai thẩm định: chỉ mời OBM thì bị từ chối
        jdbc.update("DELETE FROM appeal_reviews WHERE finding_id = ?", f1);
        entityManager.clear();
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviewers"), new AppealReviewersAddRequest(List.of(revObm)))
                .with(asWithClaims(revLead, assignPerms))).andExpect(status().isBadRequest());
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviewers"), new AppealReviewersAddRequest(List.of(revObm, revLead)))
                .with(asWithClaims(revManager, assignPerms))).andExpect(status().isOk());

        // 3.3 Trưởng nhóm mời thêm hai người → phải đủ cả 4 ý kiến mới chốt
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviewers"), new AppealReviewersAddRequest(List.of(revQc, revManager)))
                        .with(asWithClaims(revLead, assignPerms)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.appealReviews.length()").value(4));
        assertThat(jdbc.queryForObject("SELECT count(*) FROM finding_events WHERE finding_id = ? AND action = 'APPEAL_REVIEWERS_ADDED' AND actor_id = ?",
                Integer.class, f1, revLead)).isEqualTo(1);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM notifications WHERE user_id = ? AND type = 'FINDING_APPEALED'",
                Integer.class, revManager)).isEqualTo(1);

        // Kiểm tra danh sách pending-reviews của revQc có f1
        String pendingJson = mvc.perform(get("/api/v1/findings/pending-reviews")
                .with(as(revQc, QA_PERMS))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        List<Long> pendingIds = new ArrayList<>();
        jsonMapper.readTree(pendingJson).forEach(n -> pendingIds.add(n.get("id").asLong()));
        assertThat(pendingIds).contains(f1);

        // Người ngoài danh sách thẩm định gửi review -> 403
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviews"),
                new AppealReviewRequest(AppealVerdict.FINDING_VALID, "Ý kiến người ngoài"))
                .with(as(otherUser, QA_PERMS))).andExpect(status().isForbidden());

        for (long reviewer : new long[]{revObm, revLead}) {
            mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviews"),
                    new AppealReviewRequest(AppealVerdict.FINDING_VALID, null))
                    .with(as(reviewer, QA_PERMS))).andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value(FindingStatus.APPEALED.name()));
        }

        // revQc vote VALID
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviews"),
                new AppealReviewRequest(AppealVerdict.FINDING_VALID, "Lỗi đúng 100%"))
                .with(as(revQc, QA_PERMS))).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.APPEALED.name()));

        // revManager vote VALID -> Đồng thuận giữ lỗi
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/appeal-reviews"),
                new AppealReviewRequest(AppealVerdict.FINDING_VALID, "Đồng ý giữ lỗi"))
                .with(as(revManager, QA_PERMS))).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.CONFIRMED.name()))
                .andExpect(jsonPath("$.appealConclusion").value(AppealConclusion.UPHELD.name()));

        assertThat(jdbc.queryForObject("SELECT count(*) FROM finding_occurrences WHERE finding_id = ? AND source = 'APPEAL_UPHELD'",
                Integer.class, f1)).isEqualTo(1);
        LocalDate f1Deadline = jdbc.queryForObject("SELECT deadline_date FROM findings WHERE id = ?", LocalDate.class, f1);
        assertThat(f1Deadline).isAfterOrEqualTo(LocalDate.now());

        // 4. Ca đồng thuận DISMISSED (bỏ lỗi -> DISMISSED, không +1) trên f2
        mvc.perform(withJson(post("/api/v1/findings/" + f2 + "/appeal"),
                new FindingAppealRequest("Khiếu nại f2", null)).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.APPEALED.name()));

        mvc.perform(withJson(post("/api/v1/findings/" + f2 + "/appeal-reviews"),
                new AppealReviewRequest(AppealVerdict.FINDING_INVALID, "Lỗi ngoại cảnh, bỏ lỗi"))
                .with(as(revLead, QA_PERMS))).andExpect(status().isOk());

        mvc.perform(withJson(post("/api/v1/findings/" + f2 + "/appeal-reviews"),
                new AppealReviewRequest(AppealVerdict.FINDING_INVALID, "Đồng ý bỏ lỗi"))
                .with(as(revObm, QA_PERMS))).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value(FindingStatus.DISMISSED.name()))
                .andExpect(jsonPath("$.appealConclusion").value(AppealConclusion.DISMISSED.name()));

        // Bỏ lỗi không tạo finding_occurrences
        assertThat(jdbc.queryForObject("SELECT count(*) FROM finding_occurrences WHERE finding_id = ?",
                Integer.class, f2)).isEqualTo(0);

        // Kết quả chấm gốc của Chuyên viên giữ nguyên là FAIL (bất biến), nhưng findingStatus hiển thị DISMISSED
        mvc.perform(get("/api/v1/inspections/" + insId + "/items").with(as(inspector, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[1].result").value("FAIL"))
                .andExpect(jsonPath("$[1].findingStatus").value("DISMISSED"));
    }

    @Test
    void testStrictImmutabilityOfInspectionItemsAcrossEntirePostSubmitLifecycle() throws Exception {
        long inspector = insertUser("imm_insp", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("imm_cht", RoleCodes.STORE_MANAGER);
        long revObm = insertUser("imm_obm", RoleCodes.OBM);
        long revLead = insertUser("imm_lead", RoleCodes.KSVH_LEAD);

        long compId = createCompany("IC-" + suffix);
        long storeId = createStore(compId, "IR-" + suffix, 10.7769, 106.7009, 150, chtUser);
        long groupId = createCriterionGroup("IG-" + suffix);
        long c1 = createCriterion(groupId, "IC1-" + suffix, 2);
        long c2 = createCriterion(groupId, "IC2-" + suffix, 3);
        long c3 = createCriterion(groupId, "IC3-" + suffix, 5);
        long tplId = createTemplate("IT-" + suffix, List.of(c1, c2, c3));

        long insId = createApprovedPlanWithAssignment(storeId, inspector, tplId, TODAY);
        acceptInspection(insId, inspector);
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/checkin"),
                new InspectionCheckinRequest(10.7769, 106.7009)).with(as(inspector, QC_PERMS))).andExpect(status().isOk());

        // Chấm điểm và nộp phiếu
        String ev1 = evidenceKey(inspector);
        String ev2 = evidenceKey(inspector);
        List<InspectionSubmitItemRequest> submitItems = List.of(
                new InspectionSubmitItemRequest(c1, ItemResult.PASS, "Đạt chuẩn vệ sinh", null),
                new InspectionSubmitItemRequest(c2, ItemResult.FAIL, "Sàn bếp ẩm mốc", ev1),
                new InspectionSubmitItemRequest(c3, ItemResult.FAIL, "Thịt hết hạn 2 ngày", ev2)
        );
        mvc.perform(withJson(post("/api/v1/inspections/" + insId + "/submit"),
                new InspectionSubmitRequest(submitItems, "Ghi chú chấm")).with(as(inspector, QC_PERMS))).andExpect(status().isOk());

        // LƯU BASELINE SNAPSHOT trực tiếp từ bảng inspection_items ngay sau khi SUBMIT
        List<java.util.Map<String, Object>> baseline = jdbc.queryForList(
                "SELECT id, criterion_id, result, comment, evidence_urls FROM inspection_items WHERE inspection_id = ? ORDER BY id",
                insId
        );
        assertThat(baseline).hasSize(3);

        // Lấy danh sách findings
        List<Long> findingIds = jdbc.queryForList(
                "SELECT id FROM findings WHERE inspection_id = ? ORDER BY id",
                Long.class, insId
        );
        assertThat(findingIds).hasSize(2);
        long f1 = findingIds.get(0); // gắn với c2
        long f2 = findingIds.get(1); // gắn với c3

        // 1. Thao tác trên f1: CHT xác nhận trực tiếp -> đánh dấu đã khắc phục kèm bằng chứng -> nghiệm thu ĐẠT (CLOSED)
        mvc.perform(post("/api/v1/findings/" + f1 + "/confirm").with(as(chtUser, STORE_PERMS))).andExpect(status().isOk());
        String remEv = evidenceKey(chtUser);
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/submit-remediation"),
                new FindingSubmitRemediationRequest(remEv, "Lau dọn sàn", "Thoát nước kém", "Kiểm tra mỗi ca")).with(as(chtUser, STORE_PERMS))).andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/findings/" + f1 + "/verify"),
                new FindingVerifyRequest(true, "Nghiệm thu đạt")).with(as(inspector, PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.FINDING_VERIFY))).andExpect(status().isOk());

        // 2. Thao tác trên f2: CHT khiếu nại -> Hội đồng đồng thuận BỎ LỖI (DISMISSED)
        setDefaultPanel(storeId, f2, revObm, revLead);
        mvc.perform(withJson(post("/api/v1/findings/" + f2 + "/appeal"),
                new FindingAppealRequest("Khiếu nại nhãn thịt", null)).with(as(chtUser, STORE_PERMS))).andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/findings/" + f2 + "/appeal-reviews"),
                new AppealReviewRequest(AppealVerdict.FINDING_INVALID, "Bỏ lỗi")).with(as(revObm, QA_PERMS))).andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/findings/" + f2 + "/appeal-reviews"),
                new AppealReviewRequest(AppealVerdict.FINDING_INVALID, "Đồng ý")).with(as(revLead, QA_PERMS))).andExpect(status().isOk());

        // KIỂM TRA BẤT BIẾN DỮ LIỆU: Toàn bộ bảng inspection_items phải y nguyên 100% so với baseline!
        List<java.util.Map<String, Object>> current = jdbc.queryForList(
                "SELECT id, criterion_id, result, comment, evidence_urls FROM inspection_items WHERE inspection_id = ? ORDER BY id",
                insId
        );
        assertThat(current).hasSize(3);
        for (int i = 0; i < 3; i++) {
            java.util.Map<String, Object> baseRow = baseline.get(i);
            java.util.Map<String, Object> currRow = current.get(i);
            assertThat(currRow.get("id")).isEqualTo(baseRow.get("id"));
            assertThat(currRow.get("criterion_id")).isEqualTo(baseRow.get("criterion_id"));
            assertThat(currRow.get("result")).isEqualTo(baseRow.get("result"));
            assertThat(currRow.get("comment")).isEqualTo(baseRow.get("comment"));
            assertThat(currRow.get("evidence_urls")).isEqualTo(baseRow.get("evidence_urls"));
        }

        // Kiểm tra qua API GET items: result gốc của mục bị bỏ lỗi vẫn là FAIL, chỉ findingStatus là DISMISSED
        mvc.perform(get("/api/v1/inspections/" + insId + "/items").with(as(inspector, QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].result").value("PASS"))
                .andExpect(jsonPath("$[1].result").value("FAIL"))
                .andExpect(jsonPath("$[2].result").value("FAIL"))
                .andExpect(jsonPath("$[2].findingStatus").value("DISMISSED"));
    }

    @Test
    void mySubmissionsTodayIncludeOnlyMySubmittedInspectionsInVietnamBusinessDay() throws Exception {
        long inspector = insertUser("qc_daily", RoleCodes.KSVH_INSPECTOR);
        long other = insertUser("qc_other_daily", RoleCodes.KSVH_INSPECTOR);
        long manager = insertUser("cht_daily", RoleCodes.STORE_MANAGER);
        long store = createStore(createCompany("C-DAY-" + suffix), "ST-DAY-" + suffix, 10.76, 106.66, 150, manager);
        long criterion = createCriterion(createCriterionGroup("G-DAY-" + suffix), "TC-DAY-" + suffix, 3);
        long template = createTemplate("TPL-DAY-" + suffix, List.of(criterion));
        var start = BusinessDates.today(clock).atStartOfDay(BusinessDates.ZONE).toOffsetDateTime();
        String insert = "INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, status, submitted_at) VALUES (?, ?, ?, ?, ?, ?)";
        jdbc.update(insert, "D-MID-" + suffix, store, template, inspector, "AWAITING_ACK", start);
        jdbc.update(insert, "D-NEW-" + suffix, store, template, inspector, "COMPLETED", start.plusHours(1));
        jdbc.update(insert, "D-OLD-" + suffix, store, template, inspector, "SUBMITTED", start.minusSeconds(1));
        jdbc.update(insert, "D-NEXT-" + suffix, store, template, inspector, "SUBMITTED", start.plusDays(1));
        jdbc.update(insert, "D-OTHER-" + suffix, store, template, other, "SUBMITTED", start.plusHours(2));
        jdbc.update(insert, "D-OPEN-" + suffix, store, template, inspector, "IN_PROGRESS", null);

        mvc.perform(get("/api/v1/inspections/my-submissions-today").with(as(inspector, OWN_QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].code").value("D-NEW-" + suffix))
                .andExpect(jsonPath("$[1].code").value("D-MID-" + suffix));
        mvc.perform(get("/api/v1/inspections/my-submissions-today").with(as(manager, STORE_PERMS)))
                .andExpect(status().isForbidden());
    }

    @Test
    void myTasksExposeDueDateFromAssignmentOrPlanAndSortByIt() throws Exception {
        long qcUser = insertUser("qcdue", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("chtdue", RoleCodes.STORE_MANAGER);
        long companyId = createCompany("CD-" + suffix);
        long storeA = createStore(companyId, "SDA-" + suffix, 10.762622, 106.660172, 150, chtUser);
        long storeB = createStore(companyId, "SDB-" + suffix, 10.762622, 106.660172, 150, chtUser);
        long crit = createCriterion(createCriterionGroup("GD-" + suffix), "CD1-" + suffix, 2);
        long templateId = createTemplate("TPD-" + suffix, List.of(crit));

        // Phiếu A: không có hạn riêng → dùng ngày kết thúc kế hoạch (TODAY + 7)
        long insA = createApprovedPlanWithAssignment(storeA, qcUser, templateId, TODAY);
        // Phiếu B: dòng phân công có hạn riêng TODAY + 2 → thắng hạn kế hoạch
        long insB = createApprovedPlanWithAssignment(
                new PlanAssignmentRequest(storeB, qcUser, templateId, TODAY, null, null, TODAY.plusDays(2)), TODAY);

        mvc.perform(get("/api/v1/inspections/my-tasks").with(as(qcUser, OWN_QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(insB))
                .andExpect(jsonPath("$[0].dueDate").value(TODAY.plusDays(2).toString()))
                .andExpect(jsonPath("$[1].id").value(insA))
                .andExpect(jsonPath("$[1].dueDate").value(TODAY.plusDays(7).toString()));

        // Phiếu đang chấm luôn lên đầu dù hạn xa hơn
        acceptInspection(insA, qcUser);
        mvc.perform(withJson(post("/api/v1/inspections/" + insA + "/checkin"), new InspectionCheckinRequest(10.762620, 106.660170))
                .with(as(qcUser, QC_PERMS))).andExpect(status().isOk());
        mvc.perform(get("/api/v1/inspections/my-tasks").with(as(qcUser, OWN_QC_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(insA))
                .andExpect(jsonPath("$[1].id").value(insB));
    }

    @Test
    void teamTasksRequireReadAllAndIncludeOtherInspectors() throws Exception {
        long qcUser = insertUser("qcteam", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("chtteam", RoleCodes.STORE_MANAGER);
        long storeId = createStore(createCompany("CT-" + suffix), "ST-" + suffix, 10.762622, 106.660172, 150, chtUser);
        long crit = createCriterion(createCriterionGroup("GT-" + suffix), "CT1-" + suffix, 2);
        long insId = createApprovedPlanWithAssignment(storeId, qcUser, createTemplate("TPT-" + suffix, List.of(crit)), TODAY);

        // Chuyên viên chỉ có quyền xem phiếu của mình → không được xem phiếu cả đội
        mvc.perform(get("/api/v1/inspections/team-tasks").with(as(qcUser, OWN_QC_PERMS)))
                .andExpect(status().isForbidden());

        String body = mvc.perform(get("/api/v1/inspections/team-tasks").with(as(2L, QA_PERMS)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        var node = java.util.stream.StreamSupport.stream(jsonMapper.readTree(body).spliterator(), false)
                .filter(n -> n.get("id").asLong() == insId).findFirst().orElseThrow();
        assertThat(node.get("inspectorName").asText()).contains("qcteam");
        assertThat(node.get("dueDate").asText()).isEqualTo(TODAY.plusDays(7).toString());
    }

    private long createApprovedPlanWithAssignment(long storeId, long inspectorId, long templateId, LocalDate date) throws Exception {
        return createApprovedPlanWithAssignment(new PlanAssignmentRequest(storeId, inspectorId, templateId, date), date);
    }

    private long createApprovedPlanWithAssignment(PlanAssignmentRequest assignment, LocalDate date) throws Exception {
        String pCode = "PL-" + suffix + "-" + (System.nanoTime() % 100000);
        PlanCreateRequest req = new PlanCreateRequest(
                pCode, "Kế hoạch test " + pCode, date.minusDays(1), date.plusDays(7), null,
                List.of(assignment)
        );
        String res = mvc.perform(withJson(post("/api/v1/inspection-plans"), req).with(as(1L, PLAN_PERMS)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        long pId = extractId(res);
        mvc.perform(post("/api/v1/inspection-plans/" + pId + "/submit").with(as(1L, PLAN_PERMS))).andExpect(status().isOk());
        String appRes = mvc.perform(post("/api/v1/inspection-plans/" + pId + "/approve").with(as(2L, PLAN_PERMS)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return jsonMapper.readTree(appRes).get("assignments").get(0).get("inspectionId").asLong();
    }

    @Test
    void testBatchFindingOperations() throws Exception {
        long qcUser = insertUser("qc_batch", RoleCodes.KSVH_INSPECTOR);
        long chtUser = insertUser("cht_batch", RoleCodes.STORE_MANAGER);
        long companyId = createCompany("CP-BATCH-" + suffix);
        long storeId = createStore(companyId, "ST-BATCH-" + suffix, 10.7769, 106.7009, 100, chtUser);
        long groupId = createCriterionGroup("GRP-BATCH-" + suffix);
        long critId1 = createCriterion(groupId, "CRIT-B1-" + suffix, 2);
        long critId2 = createCriterion(groupId, "CRIT-B2-" + suffix, 3);
        long templateId = createTemplate("TPL-BATCH-" + suffix, List.of(critId1, critId2));

        long insId = jdbc.queryForObject("""
                INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, status, submitted_at)
                VALUES (?, ?, ?, ?, 'SUBMITTED', now()) RETURNING id""", Long.class, "INS-B-" + suffix, storeId, templateId, qcUser);
        long item1 = jdbc.queryForObject("""
                INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, base_impact, result)
                VALUES (?, ?, 'CRIT-B1', 'Tiêu chí B1', 2, 'FAIL') RETURNING id""", Long.class, insId, critId1);
        long item2 = jdbc.queryForObject("""
                INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, base_impact, result)
                VALUES (?, ?, 'CRIT-B2', 'Tiêu chí B2', 3, 'FAIL') RETURNING id""", Long.class, insId, critId2);
        long f1 = jdbc.queryForObject("""
                INSERT INTO findings(inspection_id, inspection_item_id, restaurant_id, criterion_id, base_impact, effective_impact, violation_count,
                                     calculated_score, risk_level_code, risk_level_name, deadline_date, status, description)
                VALUES (?, ?, ?, ?, 2, 2, 1, 2, 'M1', 'Thấp', current_date + 7, 'OPEN', 'Lỗi B1') RETURNING id""",
                Long.class, insId, item1, storeId, critId1);
        long f2 = jdbc.queryForObject("""
                INSERT INTO findings(inspection_id, inspection_item_id, restaurant_id, criterion_id, base_impact, effective_impact, violation_count,
                                     calculated_score, risk_level_code, risk_level_name, deadline_date, status, description)
                VALUES (?, ?, ?, ?, 3, 3, 1, 3, 'M2', 'Trung bình', current_date + 5, 'OPEN', 'Lỗi B2') RETURNING id""",
                Long.class, insId, item2, storeId, critId2);

        // 1. Batch Confirm
        var batchConfirmReq = new BatchFindingConfirmRequest(List.of(f1, f2), "Xác nhận hàng loạt");
        mvc.perform(withJson(post("/api/v1/findings/batch-confirm"), batchConfirmReq).with(as(chtUser, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.successCount").value(2));

        assertThat(jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, f1)).isEqualTo("CONFIRMED");
        assertThat(jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, f2)).isEqualTo("CONFIRMED");

        // 2. Batch Verify: kết quả theo từng lỗi (f1 đạt, f2 chưa đạt)
        // Test chạy chung một transaction với request nên Hibernate còn giữ bản CONFIRMED trong bộ nhớ:
        // đẩy thay đổi xuống DB rồi xoá cache trước khi sửa trạng thái bằng SQL.
        entityManager.flush();
        entityManager.clear();
        jdbc.update("UPDATE findings SET status = 'PENDING_VERIFICATION' WHERE id IN (?, ?)", f1, f2);
        String[] verifierPerms = {PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.FINDING_VERIFY};

        // Payload kiểu cũ của giao diện (findingIds + approved) thiếu "items" → 400, không đổi trạng thái
        mvc.perform(withJson(post("/api/v1/findings/batch-verify"),
                        java.util.Map.of("findingIds", List.of(f1, f2), "approved", true)).with(as(qcUser, verifierPerms)))
                .andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, f1))
                .isEqualTo("PENDING_VERIFICATION");

        var batchVerifyReq = new BatchFindingVerifyRequest(List.of(
                new BatchFindingVerifyRequest.BatchVerifyItem(f1, true, "Đạt"),
                new BatchFindingVerifyRequest.BatchVerifyItem(f2, false, "Chưa sạch")));
        mvc.perform(withJson(post("/api/v1/findings/batch-verify"), batchVerifyReq).with(as(qcUser, verifierPerms)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.successCount").value(2));

        assertThat(jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, f1)).isEqualTo("CLOSED");
        assertThat(jdbc.queryForObject("SELECT status FROM findings WHERE id = ?", String.class, f2)).isEqualTo("OPEN");
        assertThat(jdbc.queryForObject("SELECT verification_comment FROM findings WHERE id = ?", String.class, f2))
                .isEqualTo("Chưa sạch");
    }

    /** Nhiều lỗi cùng tiêu chí chờ xác nhận dồn: điểm, mức, hạn phải như khi xác nhận ngay sau từng phiếu. */
    @Test
    void scoreIsRecalculatedWhenFindingIsConfirmedOrAppealUpheld() throws Exception {
        long qc = insertUser("rs_qc", RoleCodes.KSVH_INSPECTOR);
        long cht = insertUser("rs_cht", RoleCodes.STORE_MANAGER);
        long obm = insertUser("rs_obm", RoleCodes.OBM);
        long lead = insertUser("rs_lead", RoleCodes.KSVH_LEAD);
        long store = createStore(createCompany("RSC-" + suffix), "RSR-" + suffix, 10.7769, 106.7009, 150, cht);
        long group = createCriterionGroup("RSG-" + suffix);

        // Xác nhận hàng loạt, gửi id ngược thứ tự
        List<Long> batch = submitThreeFindings(store, qc, createCriterion(group, "RS1-" + suffix, 1), "A");
        assertRisk(batch.get(2), 1, 1, "M2", TODAY.plusDays(30));
        mvc.perform(withJson(post("/api/v1/findings/batch-confirm"), new BatchFindingConfirmRequest(batch.reversed(), "Đã xem"))
                .with(as(cht, STORE_PERMS))).andExpect(status().isOk());
        assertRisk(batch.get(0), 1, 1, "M2", TODAY.plusDays(30));
        assertRisk(batch.get(1), 2, 2, "M2", TODAY.plusDays(30));
        assertRisk(batch.get(2), 3, 6, "M3", TODAY.plusDays(7));
        assertThat(jdbc.queryForObject("SELECT note FROM finding_events WHERE finding_id = ? AND action = 'CONFIRMED'", String.class, batch.get(2)))
                .startsWith("Đã xem\n").contains("1 điểm (M2) → 6 điểm (M3)");

        // Xác nhận muộn, hạn cũ chỉ còn 2 ngày: mức nặng hơn không được nới hạn
        List<Long> late = submitThreeFindings(store, qc, createCriterion(group, "RS2-" + suffix, 1), "B");
        entityManager.flush();
        entityManager.clear();
        jdbc.update("UPDATE findings SET deadline_date = ? WHERE id = ?", TODAY.plusDays(2), late.get(2));
        for (long id : late) {
            mvc.perform(post("/api/v1/findings/" + id + "/confirm").with(as(cht, STORE_PERMS))).andExpect(status().isOk());
        }
        assertRisk(late.get(2), 3, 6, "M3", TODAY.plusDays(2));

        // Khiếu nại bị bác: đồng thuận giữ lỗi, và họp rồi giữ lỗi
        for (boolean meeting : new boolean[]{false, true}) {
            List<Long> appealed = submitThreeFindings(store, qc, createCriterion(group, "RS" + meeting + suffix, 1), meeting ? "D" : "C");
            for (long id : appealed.subList(0, 2)) {
                mvc.perform(post("/api/v1/findings/" + id + "/confirm").with(as(cht, STORE_PERMS))).andExpect(status().isOk());
            }
            long id = appealed.get(2);
            entityManager.flush();
            jdbc.update("UPDATE org_units SET obm_user_id = ? WHERE id = ?", obm, store);
            jdbc.update("UPDATE inspections SET created_by = ? WHERE id = (SELECT inspection_id FROM findings WHERE id = ?)", lead, id);
            entityManager.clear();
            String url = "/api/v1/findings/" + id;
            if (!meeting) {
                appealAndReview(url, cht, obm, lead, AppealVerdict.FINDING_VALID, FindingStatus.CONFIRMED);
            } else {
                entityManager.flush();
                entityManager.clear();
                jdbc.update("UPDATE findings SET status = 'APPEAL_MEETING' WHERE id = ?", id);
                mvc.perform(withJson(post(url + "/conclude-appeal"), new FindingConcludeAppealRequest(AppealConclusion.UPHELD, "Họp giữ lỗi"))
                        .with(as(lead, QA_PERMS))).andExpect(status().isOk());
            }
            assertRisk(id, 3, 6, "M3", TODAY.plusDays(7));
        }
    }

    private List<Long> submitThreeFindings(long store, long qc, long criterion, String code) throws Exception {
        long template = createTemplate("RST" + code + "-" + suffix, List.of(criterion));
        List<Long> ids = new ArrayList<>();
        for (int i = 1; i <= 3; i++) {
            long ins = jdbc.queryForObject("""
                    INSERT INTO inspections(code, restaurant_id, template_id, inspector_id, status)
                    VALUES (?, ?, ?, ?, 'IN_PROGRESS') RETURNING id""", Long.class, "RS" + code + i + "-" + suffix, store, template, qc);
            jdbc.update("""
                    INSERT INTO inspection_items(inspection_id, criterion_id, criterion_code, criterion_name, base_impact)
                    VALUES (?, ?, 'RS', 'Bàn ghế bụi', 1)""", ins, criterion);
            mvc.perform(withJson(post("/api/v1/inspections/" + ins + "/submit"), new InspectionSubmitRequest(
                    List.of(new InspectionSubmitItemRequest(criterion, ItemResult.FAIL, "Lỗi", evidenceKey(qc))), null))
                    .with(as(qc, QC_PERMS))).andExpect(status().isOk());
            ids.add(jdbc.queryForObject("SELECT id FROM findings WHERE inspection_id = ?", Long.class, ins));
        }
        return ids;
    }

    private void assertRisk(long id, int count, int score, String level, LocalDate deadline) {
        entityManager.flush();
        var row = jdbc.queryForMap("SELECT violation_count, calculated_score, risk_level_code, deadline_date FROM findings WHERE id = ?", id);
        assertThat(row).containsEntry("violation_count", count).containsEntry("calculated_score", score)
                .containsEntry("risk_level_code", level).containsEntry("deadline_date", java.sql.Date.valueOf(deadline));
    }

    /** Nghiệm thu chưa đạt → CHT xem lại; xác nhận không +1 lần nữa; khiếu nại lại mở vòng mới; bỏ lỗi thì không tính tần suất. */
    @Test
    void failedVerificationReturnsToStoreAndCanBeAppealedAgain() throws Exception {
        long qc = insertUser("vf_qc", RoleCodes.KSVH_INSPECTOR);
        long cht = insertUser("vf_cht", RoleCodes.STORE_MANAGER);
        long obm = insertUser("vf_obm", RoleCodes.OBM);
        long lead = insertUser("vf_lead", RoleCodes.KSVH_LEAD);
        long store = createStore(createCompany("VFC-" + suffix), "VFR-" + suffix, 10.7769, 106.7009, 150, cht);
        long criterion = createCriterion(createCriterionGroup("VFG-" + suffix), "VF1-" + suffix, 3);
        long ins = createApprovedPlanWithAssignment(store, qc, createTemplate("VFT-" + suffix, List.of(criterion)), TODAY);
        acceptInspection(ins, qc);
        mvc.perform(withJson(post("/api/v1/inspections/" + ins + "/checkin"),
                new InspectionCheckinRequest(10.7769, 106.7009)).with(as(qc, QC_PERMS))).andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/inspections/" + ins + "/submit"), new InspectionSubmitRequest(
                List.of(new InspectionSubmitItemRequest(criterion, ItemResult.FAIL, "Lỗi", evidenceKey(qc))), null))
                .with(as(qc, QC_PERMS))).andExpect(status().isOk());
        long id = jdbc.queryForObject("SELECT id FROM findings WHERE inspection_id = ?", Long.class, ins);
        String url = "/api/v1/findings/" + id;
        setDefaultPanel(store, id, obm, lead);

        // Vòng 1: khiếu nại bị bác (+1) → khắc phục → nghiệm thu chưa đạt (+1)
        appealAndReview(url, cht, obm, lead, AppealVerdict.FINDING_VALID, FindingStatus.CONFIRMED);
        failVerification(url, cht, qc);
        assertThat(occurrences(id)).isEqualTo(2);

        // Xác nhận lại: không +1 thêm cho cùng lần chưa đạt; chưa đạt tiếp thì +1
        mvc.perform(post(url + "/confirm").with(as(cht, STORE_PERMS))).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CONFIRMED"));
        assertThat(occurrences(id)).isEqualTo(2);
        failVerification(url, cht, qc);
        assertThat(occurrences(id)).isEqualTo(3);

        // Khiếu nại lại: vòng 2, cùng người thẩm định gửi ý kiến được, ý kiến vòng 1 còn nguyên
        appealAndReview(url, cht, obm, lead, AppealVerdict.FINDING_INVALID, FindingStatus.DISMISSED);
        assertThat(jdbc.queryForObject("SELECT appeal_round FROM findings WHERE id = ?", Integer.class, id)).isEqualTo(2);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM appeal_reviews WHERE finding_id = ?", Integer.class, id)).isEqualTo(4);
        assertThat(jdbc.queryForObject("SELECT status FROM inspections WHERE id = ?", String.class, ins)).isEqualTo("COMPLETED");
        // Giữ dòng lịch sử nhưng lỗi đã bỏ thì không tính tần suất
        assertThat(occurrences(id)).isEqualTo(3);
        assertThat(occurrenceRepository.findOccurredAt(store, criterion)).isEmpty();
        assertThat(occurrenceRepository.findByRestaurantIdOrderByOccurredAtDesc(store)).isEmpty();
        assertThat(occurrenceRepository.findByRestaurantIdAndCriterionIdIn(store, List.of(criterion))).isEmpty();
    }

    /** Lỗi M3, M4 phải ghi nguyên nhân và cách phòng tái diễn; M1, M2 thì không. Lịch sử giữ lại nội dung từng vòng. */
    @Test
    void highRiskRemediationRequiresRootCauseAndPrevention() throws Exception {
        long qc = insertUser("rc_qc", RoleCodes.KSVH_INSPECTOR);
        long cht = insertUser("rc_cht", RoleCodes.STORE_MANAGER);
        long store = createStore(createCompany("RCC-" + suffix), "RCR-" + suffix, 10.7769, 106.7009, 150, cht);
        long group = createCriterionGroup("RCG-" + suffix);
        long low = createCriterion(group, "RC1-" + suffix, 1);
        long high = createCriterion(group, "RC2-" + suffix, 1);
        long ins = createApprovedPlanWithAssignment(store, qc, createTemplate("RCT-" + suffix, List.of(low, high)), TODAY);
        acceptInspection(ins, qc);
        mvc.perform(withJson(post("/api/v1/inspections/" + ins + "/checkin"),
                new InspectionCheckinRequest(10.7769, 106.7009)).with(as(qc, QC_PERMS))).andExpect(status().isOk());
        mvc.perform(withJson(post("/api/v1/inspections/" + ins + "/submit"), new InspectionSubmitRequest(List.of(
                new InspectionSubmitItemRequest(low, ItemResult.FAIL, "Lỗi", evidenceKey(qc)),
                new InspectionSubmitItemRequest(high, ItemResult.FAIL, "Lỗi", evidenceKey(qc))), null))
                .with(as(qc, QC_PERMS))).andExpect(status().isOk());
        entityManager.flush();
        entityManager.clear();
        jdbc.update("UPDATE findings SET status = 'CONFIRMED', risk_level_code = CASE WHEN criterion_id = ? THEN 'M3' ELSE 'M2' END WHERE inspection_id = ?", high, ins);
        long lowId = jdbc.queryForObject("SELECT id FROM findings WHERE inspection_id = ? AND criterion_id = ?", Long.class, ins, low);
        long highId = jdbc.queryForObject("SELECT id FROM findings WHERE inspection_id = ? AND criterion_id = ?", Long.class, ins, high);

        mvc.perform(withJson(post("/api/v1/findings/" + lowId + "/submit-remediation"),
                        new FindingSubmitRemediationRequest(evidenceKey(cht), null, null, null)).with(as(cht, STORE_PERMS)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.rootCauseRequired").value(false));

        String url = "/api/v1/findings/" + highId + "/submit-remediation";
        String evidence = evidenceKey(cht);
        mvc.perform(withJson(post(url), new FindingSubmitRemediationRequest(evidence, "Đã lau", "Ống rò", "  ")).with(as(cht, STORE_PERMS)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Lỗi mức M3 bắt buộc ghi nguyên nhân và cách phòng tái diễn"));
        mvc.perform(withJson(post(url), new FindingSubmitRemediationRequest(evidence, "Đã lau", " Ống rò ", "Kiểm tra mỗi tuần")).with(as(cht, STORE_PERMS)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.rootCauseRequired").value(true))
                .andExpect(jsonPath("$.rootCause").value("Ống rò"))
                .andExpect(jsonPath("$.preventiveAction").value("Kiểm tra mỗi tuần"));
        entityManager.flush();
        assertThat(jdbc.queryForObject("SELECT note FROM finding_events WHERE finding_id = ? AND action = 'REMEDIATION_SUBMITTED'", String.class, highId))
                .isEqualTo("Đã lau\nNguyên nhân: Ống rò\nPhòng tái diễn: Kiểm tra mỗi tuần");
    }

    private int occurrences(long findingId) {
        entityManager.flush();
        return jdbc.queryForObject("SELECT count(*) FROM finding_occurrences WHERE finding_id = ?", Integer.class, findingId);
    }

    private void failVerification(String url, long cht, long qc) throws Exception {
        mvc.perform(withJson(post(url + "/submit-remediation"), new FindingSubmitRemediationRequest(evidenceKey(cht), null, "Thiếu người trực", "Phân ca trực"))
                .with(as(cht, STORE_PERMS))).andExpect(status().isOk());
        String[] perms = {PermissionCodes.INSPECTION_READ_OWN, PermissionCodes.FINDING_VERIFY};
        mvc.perform(withJson(post(url + "/verify"), new FindingVerifyRequest(false, " ")).with(as(qc, perms)))
                .andExpect(status().isBadRequest());
        mvc.perform(withJson(post(url + "/verify"), new FindingVerifyRequest(false, "Chưa sạch")).with(as(qc, perms)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.verificationComment").value("Chưa sạch"));
    }

    private void appealAndReview(String url, long cht, long obm, long lead, AppealVerdict verdict, FindingStatus expected) throws Exception {
        mvc.perform(withJson(post(url + "/appeal"), new FindingAppealRequest("Khiếu nại", null)).with(as(cht, STORE_PERMS)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("APPEALED"))
                .andExpect(jsonPath("$.appealConclusion").doesNotExist())
                .andExpect(jsonPath("$.appealReviews.length()").value(2));
        mvc.perform(withJson(post(url + "/appeal-reviews"), new AppealReviewRequest(verdict, null)).with(as(obm, QA_PERMS)))
                .andExpect(status().isOk());
        mvc.perform(withJson(post(url + "/appeal-reviews"), new AppealReviewRequest(verdict, null)).with(as(lead, QA_PERMS)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value(expected.name()));
    }

    /** OBM của nhà hàng và Trưởng nhóm lập kế hoạch – hai người hệ thống tự đưa vào hội đồng thẩm định. */
    private void setDefaultPanel(long storeId, long findingId, long obmId, long leadId) {
        entityManager.flush();
        jdbc.update("UPDATE org_units SET obm_user_id = ? WHERE id = ?", obmId, storeId);
        jdbc.update("""
                UPDATE inspection_plans SET created_by = ?
                WHERE id = (SELECT i.plan_id FROM inspections i JOIN findings f ON f.inspection_id = i.id WHERE f.id = ?)
                """, leadId, findingId);
        entityManager.clear();
    }

    private long insertUser(String prefix, String roleCode) {
        Long id = jdbc.queryForObject("""
                INSERT INTO users (username, password_hash, full_name, active) VALUES (?, '{noop}x', ?, true) RETURNING id
                """, Long.class, prefix + "_" + suffix.toLowerCase(), "Test " + prefix + " " + suffix);
        jdbc.update("INSERT INTO user_roles (user_id, role_id) SELECT ?, id FROM roles WHERE code = ?", id, roleCode);
        return id;
    }

    // Helper methods to populate DB entities
    private long createCompany(String code) {
        return jdbc.queryForObject(
                "INSERT INTO companies(code, name, active, created_at, updated_at) " +
                        "VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, code, "Công ty " + code);
    }

    private long createStore(long companyId, String code, double lat, double lng, int radius, long storeManagerId) {
        return jdbc.queryForObject(
                "INSERT INTO org_units(company_id, code, name, unit_type, latitude, longitude, checkin_radius_m, store_manager_user_id, active, created_at, updated_at) " +
                        "VALUES (?, ?, ?, 'RESTAURANT', ?, ?, ?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, companyId, code, "Cửa hàng " + code, lat, lng, radius, storeManagerId);
    }

    private long createCriterionGroup(String code) {
        return jdbc.queryForObject(
                "INSERT INTO criterion_groups(code, name, active, created_at, updated_at) " +
                        "VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, code, "Nhóm " + code);
    }

    private long createCriterion(long groupId, String code, int impact) {
        return jdbc.queryForObject(
                "INSERT INTO criteria(group_id, code, name, base_impact, active, created_at, updated_at) " +
                        "VALUES (?, ?, ?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, groupId, code, "Tiêu chí " + code, impact);
    }

    private long createTemplate(String code, List<Long> criteriaIds) {
        Long templateId = jdbc.queryForObject(
                "INSERT INTO inspection_templates(code, name, active, created_at, updated_at) " +
                        "VALUES (?, ?, true, NOW(), NOW()) RETURNING id",
                Long.class, code, "Mẫu " + code);

        for (int i = 0; i < criteriaIds.size(); i++) {
            jdbc.update(
                    "INSERT INTO template_criteria(template_id, criterion_id, sort_order) VALUES (?, ?, ?)",
                    templateId, criteriaIds.get(i), i + 1);
        }
        return templateId;
    }

    private long extractId(String json) {
        return jsonMapper.readTree(json).get("id").asLong();
    }
}
