package vn.ksvh.qc.notification.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.api.event.*;
import vn.ksvh.qc.notification.domain.NotificationType;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventListener {

    /** Khớp AREA_ACCESS.admin ở frontend: có một trong các quyền này mới vào được /admin. */
    private static final Set<String> ADMIN_AREA_PERMISSIONS = Set.of(
            PermissionCodes.USER_READ, PermissionCodes.ROLE_MANAGE, PermissionCodes.EMPLOYEE_READ,
            PermissionCodes.ORGANIZATION_MANAGE, PermissionCodes.CRITERIA_MANAGE, PermissionCodes.PLAN_READ,
            PermissionCodes.INSPECTION_READ_ALL, PermissionCodes.REPORT_READ);

    /** Trang lỗi & nghiệm thu trên giao diện điện thoại (CHT, OBM, Chuyên viên). */
    private static final String QC_FINDINGS = "/qc?tab=findings";
    private static final DateTimeFormatter DATE = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final String QC_HOME = "/qc";
    private static final String QC_SCHEDULE = "/qc?tab=schedule";

    private final NotificationService notificationService;
    private final UserAccountApi userAccountApi;
    private final OrgUnitLookupApi orgUnitLookupApi;

    @EventListener
    @Transactional
    public void onDailyScheduleReminder(DailyScheduleReminderEvent event) {
        if (event.inspectorId() == null || event.taskCount() <= 0) {
            return;
        }
        String preview = event.restaurantNames().isEmpty()
                ? ""
                : " (" + String.join(", ", event.restaurantNames())
                        + (event.taskCount() > event.restaurantNames().size() ? "…" : "") + ")";
        List<String> parts = new ArrayList<>();
        if (event.scheduledCount() > 0) {
            parts.add(event.scheduledCount() + " phiếu có lịch kiểm tra hôm nay");
        }
        if (event.dueCount() > 0) {
            parts.add(event.dueCount() + " phiếu đến hạn hoàn thành hôm nay");
        }
        notificationService.create(
                event.inspectorId(),
                NotificationType.DAILY_SCHEDULE_REMINDER,
                "Lịch kiểm tra hôm nay",
                "Bạn có " + String.join(" và ", parts) + preview + ". Bấm để xem lịch việc.",
                QC_SCHEDULE
        );
    }

    @EventListener
    @Transactional
    public void onPlanSubmitted(PlanSubmittedEvent event) {
        log.info("Handling PlanSubmittedEvent: planId={}", event.planId());
        // Chỉ báo người duyệt được; người vừa gửi không cần nhận lại tin của chính mình.
        List<Long> approvers = getActiveUserIdsWithRoles(List.of(RoleCodes.KSVH_MANAGER, RoleCodes.KSVH_LEAD)).stream()
                .filter(id -> !Objects.equals(id, event.createdBy()))
                .filter(id -> userAccountApi.findById(id)
                        .map(a -> a.permissions().contains(PermissionCodes.PLAN_APPROVE)).orElse(false))
                .toList();
        notificationService.createBatch(
                approvers,
                NotificationType.PLAN_SUBMITTED,
                "Kế hoạch kiểm tra mới chờ duyệt",
                "Kế hoạch " + event.planCode() + " - " + event.title() + " đã được gửi duyệt bởi " + event.createdByName(),
                "/admin/plans?plan=" + event.planId()
        );
    }

    @EventListener
    @Transactional
    public void onPlanApproved(PlanApprovedEvent event) {
        log.info("Handling PlanApprovedEvent: planId={}", event.planId());
        if (event.createdBy() != null) {
            notificationService.create(
                    event.createdBy(),
                    NotificationType.PLAN_APPROVED,
                    "Kế hoạch kiểm tra đã được phê duyệt",
                    "Kế hoạch " + event.planCode() + " đã được phê duyệt bởi " + event.approverName()
                            + ". " + event.createdInspectionCount() + " phiếu kiểm tra định kỳ đã được khởi tạo.",
                    "/admin/plans?plan=" + event.planId()
            );
        }
        if (event.assignedInspectorIds() != null && !event.assignedInspectorIds().isEmpty()) {
            Set<Long> inspectors = event.assignedInspectorIds().stream()
                    .filter(id -> !Objects.equals(id, event.createdBy()))
                    .collect(Collectors.toSet());
            notificationService.createBatch(
                    inspectors,
                    NotificationType.INSPECTION_ASSIGNED,
                    "Bạn được phân công kiểm tra theo kế hoạch",
                    "Kế hoạch " + event.planCode() + " đã được duyệt. Bạn có phiếu kiểm tra mới được phân công.",
                    "/qc?tab=tasks&task=receive"
            );
        }
    }

    @EventListener
    @Transactional
    public void onPlanRejected(PlanRejectedEvent event) {
        log.info("Handling PlanRejectedEvent: planId={}", event.planId());
        if (event.createdBy() != null) {
            notificationService.create(
                    event.createdBy(),
                    NotificationType.PLAN_REJECTED,
                    "Kế hoạch kiểm tra bị từ chối",
                    "Kế hoạch " + event.planCode() + " bị từ chối bởi " + event.approverName() + ". Lý do: " + event.reason(),
                    "/admin/plans?plan=" + event.planId()
            );
        }
    }

    @EventListener
    @Transactional
    public void onInspectionAssigned(InspectionAssignedEvent event) {
        log.info("Handling InspectionAssignedEvent: insId={}", event.inspectionId());
        notificationService.create(
                event.inspectorId(),
                NotificationType.INSPECTION_ASSIGNED,
                "Bạn được phân công phiếu kiểm tra mới",
                "Phiếu " + event.inspectionCode() + " tại " + event.restaurantName() + " (" + kindLabel(event.inspectionType()) + ")",
                "/qc?tab=tasks&task=receive"
        );
    }

    @EventListener
    @Transactional
    public void onInspectionSubmitted(InspectionSubmittedEvent event) {
        log.info("Handling InspectionSubmittedEvent: insId={}, findingsCount={}", event.inspectionId(), event.findingsCount());
        OrgUnitRef res = orgUnitLookupApi.findRefs(List.of(event.restaurantId())).get(event.restaurantId());
        if (res == null) return;

        List<Long> targets = new ArrayList<>();
        if (res.storeManagerUserId() != null) targets.add(res.storeManagerUserId());
        if (res.obmUserId() != null) targets.add(res.obmUserId());
        String where = "Phiếu " + event.inspectionCode() + " tại " + event.restaurantName();
        String findingsAdmin = "/admin/findings?inspectionId=" + event.inspectionId();

        if (event.verification()) {
            // Phiếu nghiệm thu khắc phục: kết quả từng lỗi đã có thông báo FINDING_VERIFIED, đây là tóm tắt.
            boolean allPassed = event.findingsCount() == 0;
            notifyEach(targets, NotificationType.INSPECTION_SUBMITTED,
                    allPassed ? "Kết quả nghiệm thu: tất cả lỗi đã đạt"
                            : "Kết quả nghiệm thu: " + event.findingsCount() + " lỗi chưa đạt",
                    allPassed ? where + " đã nghiệm thu, các lỗi đều khắc phục đạt và được đóng."
                            : where + " đã nghiệm thu, " + event.findingsCount()
                            + " lỗi chưa đạt (+1 lần tần suất), vui lòng xem lại để xác nhận hoặc khiếu nại.",
                    findingsAdmin, QC_FINDINGS);
        } else if (event.findingsCount() > 0) {
            notifyEach(targets, NotificationType.INSPECTION_SUBMITTED,
                    "Biên bản kiểm tra ghi nhận " + event.findingsCount() + " lỗi vi phạm",
                    where + " ghi nhận " + event.findingsCount() + " lỗi. Vui lòng xác nhận hoặc khiếu nại trong vòng 24h.",
                    findingsAdmin, QC_FINDINGS);
        } else {
            notifyEach(targets, NotificationType.INSPECTION_SUBMITTED,
                    "Phiếu kiểm tra đạt chuẩn (không có lỗi)",
                    where + " đã hoàn thành, không phát hiện lỗi vi phạm.",
                    "/admin/inspections?inspection=" + event.inspectionId(), QC_HOME);
        }
    }

    @EventListener
    @Transactional
    public void onFindingAppealed(FindingAppealedEvent event) {
        log.info("Handling FindingAppealedEvent: findingId={}", event.findingId());
        notifyEach(
                event.reviewerIds(),
                NotificationType.FINDING_APPEALED,
                "Yêu cầu thẩm định khiếu nại lỗi vi phạm",
                "Nhà hàng " + event.restaurantName() + " khiếu nại lỗi " + event.criterionName()
                        + " (#" + event.findingId() + "). Vui lòng thẩm định.",
                "/admin/findings?status=PENDING_REVIEW&finding=" + event.findingId(),
                QC_FINDINGS + "&finding=" + event.findingId()
        );
    }

    @EventListener
    @Transactional
    public void onAppealMeetingRequired(AppealMeetingRequiredEvent event) {
        log.info("Handling AppealMeetingRequiredEvent: findingId={}", event.findingId());
        List<Long> managers = getActiveUserIdsWithRoles(List.of(RoleCodes.KSVH_MANAGER, RoleCodes.KSVH_LEAD));
        notificationService.createBatch(
                managers,
                NotificationType.APPEAL_MEETING_REQUIRED,
                "Cần tổ chức họp giải quyết bất đồng khiếu nại",
                "Hội đồng thẩm định bất đồng ý kiến về lỗi #" + event.findingId()
                        + " (" + event.criterionName() + ") tại " + event.restaurantName()
                        + ". Cần Quản lý KSVH chủ trì họp.",
                "/admin/findings?status=APPEAL_MEETING&finding=" + event.findingId()
        );
    }

    @EventListener
    @Transactional
    public void onFindingAppealConcluded(FindingAppealConcludedEvent event) {
        log.info("Handling FindingAppealConcludedEvent: findingId={}", event.findingId());
        OrgUnitRef res = orgUnitLookupApi.findRefs(List.of(event.restaurantId())).get(event.restaurantId());
        if (res == null || res.storeManagerUserId() == null) return;

        boolean upheld = "UPHELD".equalsIgnoreCase(event.conclusion());
        notifyEach(
                List.of(res.storeManagerUserId()),
                NotificationType.FINDING_APPEAL_CONCLUDED,
                "Kết quả thẩm định khiếu nại lỗi #" + event.findingId(),
                "Khiếu nại lỗi " + event.criterionName() + " đã có kết luận: "
                        + (upheld ? "Giữ nguyên lỗi (Bác khiếu nại)" : "Chấp nhận khiếu nại (Huỷ bỏ lỗi)"),
                "/admin/findings?finding=" + event.findingId(), QC_FINDINGS + "&finding=" + event.findingId()
        );
    }

    @EventListener
    @Transactional
    public void onRemediationSubmitted(RemediationSubmittedEvent event) {
        log.info("Handling RemediationSubmittedEvent: findingId={}", event.findingId());
        notifyEach(
                java.util.Collections.singletonList(event.inspectorId()),
                NotificationType.REMEDIATION_SUBMITTED,
                "Nhà hàng đã nộp bằng chứng khắc phục",
                "Nhà hàng " + event.restaurantName() + " đã nộp bằng chứng khắc phục lỗi #" + event.findingId()
                        + " (" + event.criterionName() + "). Vui lòng nghiệm thu.",
                "/admin/findings?finding=" + event.findingId(), QC_FINDINGS + "&finding=" + event.findingId()
        );
    }

    @EventListener
    @Transactional
    public void onFindingVerified(FindingVerifiedEvent event) {
        log.info("Handling FindingVerifiedEvent: findingId={}", event.findingId());
        OrgUnitRef res = orgUnitLookupApi.findRefs(List.of(event.restaurantId())).get(event.restaurantId());
        if (res == null || res.storeManagerUserId() == null) return;

        notifyEach(
                List.of(res.storeManagerUserId()),
                NotificationType.FINDING_VERIFIED,
                "Kết quả nghiệm thu khắc phục lỗi #" + event.findingId(),
                "Lỗi " + event.criterionName() + " tại " + event.restaurantName() + " đã được chuyên viên nghiệm thu: "
                        + (event.passed() ? "ĐẠT YÊU CẦU (Đã đóng lỗi)" : "CHƯA ĐẠT (Tăng 1 lần tần suất vi phạm). Vui lòng xem lại để xác nhận hoặc khiếu nại."),
                "/admin/findings?finding=" + event.findingId(), QC_FINDINGS + "&finding=" + event.findingId()
        );
    }

    @EventListener
    @Transactional
    public void onFindingM4Alert(FindingM4AlertEvent event) {
        log.info("Handling FindingM4AlertEvent: findingId={}", event.findingId());
        List<Long> alertUsers = getActiveUserIdsWithRoles(List.of(RoleCodes.EXECUTIVE, RoleCodes.KSVH_MANAGER));
        notifyEach(
                alertUsers,
                NotificationType.FINDING_M4_ALERT,
                "CẢNH BÁO: Phát hiện lỗi rủi ro nghiêm trọng M4",
                "Lỗi #" + event.findingId() + " (" + event.criterionName() + ") tại " + event.restaurantName()
                        + " đạt mức rủi ro nghiêm trọng M4 (" + event.calculatedScore() + " điểm). Hạn khắc phục: 1 ngày.",
                "/admin/findings?finding=" + event.findingId(), QC_FINDINGS + "&finding=" + event.findingId()
        );
    }

    @EventListener
    @Transactional
    public void onFindingOverdue(FindingOverdueEvent event) {
        log.info("Handling FindingOverdueEvent: findingId={}", event.findingId());
        OrgUnitRef res = orgUnitLookupApi.findRefs(List.of(event.restaurantId())).get(event.restaurantId());
        if (res == null) return;

        List<Long> targets = new ArrayList<>();
        if (res.storeManagerUserId() != null) targets.add(res.storeManagerUserId());
        if (res.obmUserId() != null) targets.add(res.obmUserId());

        notifyEach(
                targets,
                NotificationType.FINDING_OVERDUE,
                "Quá hạn khắc phục: Lỗi #" + event.findingId() + " đã bị +1 tần suất",
                "Lỗi " + event.criterionName() + " tại " + event.restaurantName()
                        + " đã quá hạn khắc phục. Hệ thống đã tự động ghi nhận +1 tần suất vi phạm (điểm mới: "
                        + event.newScore() + " điểm)."
                        + (event.newDeadline() == null ? "" : " Hạn khắc phục mới: " + DATE.format(event.newDeadline()) + "."),
                "/admin/findings?finding=" + event.findingId(), QC_FINDINGS + "&finding=" + event.findingId()
        );
    }

    @EventListener
    @Transactional
    public void onFindingResponseReminder(FindingResponseReminderEvent event) {
        notificationService.create(
                event.storeManagerId(),
                NotificationType.FINDING_RESPONSE_REMINDER,
                "Nhắc phản hồi biên bản · " + event.restaurantName(),
                event.restaurantName() + " có " + event.findingCount()
                        + " lỗi đã chờ phản hồi ít nhất 24 giờ. Vui lòng xác nhận hoặc gửi khiếu nại.",
                QC_FINDINGS
        );
    }

    @EventListener
    @Transactional
    public void onFindingReminderDue(FindingReminderDueEvent event) {
        log.info("Handling FindingReminderDueEvent: findingId={}", event.findingId());
        OrgUnitRef res = orgUnitLookupApi.findRefs(List.of(event.restaurantId())).get(event.restaurantId());
        if (res == null) return;

        List<Long> targets = new ArrayList<>();
        if (res.storeManagerUserId() != null) targets.add(res.storeManagerUserId());
        if (res.obmUserId() != null) targets.add(res.obmUserId());

        notifyEach(
                targets,
                NotificationType.FINDING_REMINDER_DUE,
                "Nhắc nhở: Lỗi #" + event.findingId() + " sắp đến hạn khắc phục",
                "Lỗi " + event.criterionName() + " tại " + event.restaurantName()
                        + " sẽ hết hạn khắc phục vào ngày " + DATE.format(event.deadlineDate()) + ". Vui lòng hoàn thành khắc phục đúng hạn.",
                "/admin/findings?finding=" + event.findingId(), QC_FINDINGS + "&finding=" + event.findingId()
        );
    }

    /**
     * Gửi cho từng người, đường dẫn theo khu vực người đó vào được: có quyền dashboard → link /admin,
     * không (CHT, OBM, Chuyên viên) → link /qc. Một người giữ 2 vai trò (vd CHT kiêm OBM) chỉ nhận 1 lần.
     */
    private void notifyEach(Collection<Long> userIds, NotificationType type, String title, String body,
                            String adminLink, String qcLink) {
        if (userIds == null) return;
        for (Long uid : new LinkedHashSet<>(userIds)) {
            if (uid != null) {
                notificationService.create(uid, type, title, body, linkFor(uid, adminLink, qcLink));
            }
        }
    }

    private String linkFor(Long userId, String adminLink, String qcLink) {
        boolean dashboard = userAccountApi.findById(userId)
                .map(a -> a.permissions().stream().anyMatch(ADMIN_AREA_PERMISSIONS::contains))
                .orElse(false);
        return dashboard ? adminLink : qcLink;
    }

    private List<Long> getActiveUserIdsWithRoles(List<String> roleCodes) {
        return userAccountApi.findActiveUsersByRoleIn(roleCodes).stream()
                .map(UserSummary::id)
                .toList();
    }

    /** Tên loại kiểm tra hiển thị cho người dùng (event chỉ mang tên enum). */
    private static String kindLabel(String kind) {
        if (kind == null) return "";
        return switch (kind) {
            case "PERIODIC" -> "định kỳ";
            case "SURPRISE" -> "đột xuất";
            case "VERIFICATION" -> "kiểm tra khắc phục";
            default -> kind;
        };
    }
}
