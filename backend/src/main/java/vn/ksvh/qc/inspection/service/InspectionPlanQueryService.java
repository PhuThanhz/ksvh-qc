package vn.ksvh.qc.inspection.service;

import java.math.BigDecimal;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.ksvh.qc.criteria.api.CriteriaLookupApi;
import vn.ksvh.qc.criteria.api.CriterionRef;
import vn.ksvh.qc.criteria.api.TemplateRef;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.PlanAssignmentRequest;
import vn.ksvh.qc.inspection.dto.PlanAssignmentResponse;
import vn.ksvh.qc.inspection.dto.PlanProgress;
import vn.ksvh.qc.inspection.dto.PlanResponse;
import vn.ksvh.qc.inspection.dto.PlanRestaurantMatch;
import vn.ksvh.qc.inspection.dto.PriorFindingsWarning;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.error.NotFoundException;
import vn.ksvh.qc.shared.util.BusinessDates;
import vn.ksvh.qc.shared.web.PageResponse;
import vn.ksvh.qc.shared.web.SortKeys;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InspectionPlanQueryService {

    private final Clock clock;
    private final InspectionPlanRepository planRepository;
    private final UserAccountApi userAccountApi;
    private final PlanAssignmentRepository planAssignmentRepository;
    private final OrgUnitLookupApi orgUnitLookupApi;
    private final CriteriaLookupApi criteriaLookupApi;
    private final InspectionRepository inspectionRepository;
    private final FindingRepository findingRepository;
    private final PlanProgressService planProgressService;
    private final PlanAssignmentChecker assignmentChecker;

    private static final SortKeys<InspectionPlan> SORT_KEYS = new SortKeys<InspectionPlan>()
            .fields("createdAt", "title", "planCode", "endDate")
            .rank("inspectionKind", InspectionKind.class)
            .sql("createdByName", String.class, "(select u.full_name from users u where u.id = ?)", "createdBy")
            // Cùng thứ tự với PlanStage: nháp, chờ duyệt, từ chối, đã duyệt, đang thực hiện, hoàn thành
            .sql("stage", Integer.class, """
                    case ? when 'DRAFT' then 0 when 'PENDING_APPROVAL' then 1 when 'REJECTED' then 2
                    else (select case when count(*) filter (where i.id is null or i.status in ('ASSIGNED', 'IN_PROGRESS', 'SUBMITTED')) = 0 then 5
                                      when count(*) filter (where i.status in ('IN_PROGRESS', 'SUBMITTED', 'AWAITING_ACK', 'COMPLETED')) > 0 then 4
                                      else 3 end
                            from inspection_plan_assignments a left join inspections i on i.id = a.inspection_id where a.plan_id = ?) end""",
                    "status", "id")
            // Tỷ lệ nhà hàng đã nộp, không tính phiếu huỷ; kế hoạch chưa duyệt nằm cuối
            .sql("progress", BigDecimal.class, """
                    case when ? <> 'APPROVED' then null
                    else (select count(*) filter (where i.status in ('SUBMITTED', 'AWAITING_ACK', 'COMPLETED')) * 1.0
                                 / nullif(count(*) filter (where i.status is distinct from 'CANCELLED'), 0)
                            from inspection_plan_assignments a left join inspections i on i.id = a.inspection_id where a.plan_id = ?) end""",
                    "status", "id");

    public PageResponse<PlanResponse> search(String keyword, PlanStatus status, PlanView view, LocalDate month, Pageable pageable) {
        Specification<InspectionPlan> spec = Specification.unrestricted();
        List<Long> matchedRestaurantIds = orgUnitLookupApi.findIdsByKeyword(keyword);
        if (StringUtils.hasText(keyword)) {
            String kw = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("planCode")), kw),
                    cb.like(cb.lower(root.get("title")), kw),
                    hasRestaurant(root, q, cb, matchedRestaurantIds)
            ));
        }
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (view != null) {
            spec = spec.and(planProgressService.viewSpec(view));
        }
        if (month != null) {
            // Kế hoạch thuộc tháng của hạn hoàn thành (giống cách sinh mã KH-yyyyMM)
            LocalDate first = month.withDayOfMonth(1);
            spec = spec.and((root, q, cb) -> cb.between(root.get("endDate"), first, first.plusMonths(1).minusDays(1)));
        }
        var page = SORT_KEYS.search(spec, pageable, planRepository::findAll);

        var userIds = page.getContent().stream()
                .flatMap(p -> Stream.of(p.getCreatedBy(), p.getApprovedBy()))
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        Map<Long, UserSummary> users = userAccountApi.findSummaries(userIds);

        var planIds = page.getContent().stream().map(InspectionPlan::getId).toList();
        Map<Long, Long> counts = planIds.isEmpty() ? Map.of() : planAssignmentRepository.countByPlanIdIn(planIds).stream()
                .collect(Collectors.toMap(
                        row -> ((Number) row[0]).longValue(),
                        row -> ((Number) row[1]).longValue()
                ));
        Map<Long, PlanProgress> progress = planProgressService.progressOf(planIds);
        Map<Long, List<PlanRestaurantMatch>> matches = restaurantMatches(planIds, matchedRestaurantIds);

        return PageResponse.of(page, p -> {
            String createdByName = p.getCreatedBy() != null && users.containsKey(p.getCreatedBy())
                    ? users.get(p.getCreatedBy()).fullName() : null;
            String approvedByName = p.getApprovedBy() != null && users.containsKey(p.getApprovedBy())
                    ? users.get(p.getApprovedBy()).fullName() : null;
            int count = counts.getOrDefault(p.getId(), 0L).intValue();
            return PlanResponse.from(p, createdByName, approvedByName, count, progress.getOrDefault(p.getId(), PlanProgress.EMPTY), List.of(),
                    matches.getOrDefault(p.getId(), List.of()));
        });
    }

    private static Predicate hasRestaurant(Root<InspectionPlan> plan, CriteriaQuery<?> q, CriteriaBuilder cb, List<Long> restaurantIds) {
        if (restaurantIds.isEmpty()) {
            return cb.disjunction();
        }
        var sub = q.subquery(Long.class);
        var a = sub.from(PlanAssignment.class);
        sub.select(a.get("id")).where(cb.equal(a.get("planId"), plan.get("id")), a.get("restaurantId").in(restaurantIds));
        return cb.exists(sub);
    }

    /** Nhà hàng khớp từ khoá của từng kế hoạch trên trang, kèm trạng thái phiếu để xem ngay đang tới bước nào. */
    private Map<Long, List<PlanRestaurantMatch>> restaurantMatches(List<Long> planIds, List<Long> restaurantIds) {
        if (planIds.isEmpty() || restaurantIds.isEmpty()) {
            return Map.of();
        }
        List<PlanAssignment> rows = planAssignmentRepository
                .findByPlanIdInAndRestaurantIdInOrderBySortOrderAscIdAsc(planIds, restaurantIds);
        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(
                rows.stream().map(PlanAssignment::getRestaurantId).distinct().toList());
        Map<Long, InspectionStatus> statuses = inspectionRepository.findAllById(
                        rows.stream().map(PlanAssignment::getInspectionId).filter(Objects::nonNull).toList()).stream()
                .collect(Collectors.toMap(Inspection::getId, Inspection::getStatus));
        return rows.stream().collect(Collectors.groupingBy(PlanAssignment::getPlanId, Collectors.mapping(a -> {
            OrgUnitRef r = restaurants.get(a.getRestaurantId());
            return new PlanRestaurantMatch(a.getId(), r != null ? r.name() : "#" + a.getRestaurantId(), a.getInspectionId(),
                    a.getInspectionId() == null ? null : statuses.get(a.getInspectionId()));
        }, Collectors.toList())));
    }

    public PlanResponse get(Long id) {
        InspectionPlan p = planRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy kế hoạch #" + id));
        var users = userAccountApi.findSummaries(Stream.of(p.getCreatedBy(), p.getApprovedBy()).filter(Objects::nonNull).toList());
        String createdByName = p.getCreatedBy() != null && users.containsKey(p.getCreatedBy()) ? users.get(p.getCreatedBy()).fullName() : null;
        String approvedByName = p.getApprovedBy() != null && users.containsKey(p.getApprovedBy()) ? users.get(p.getApprovedBy()).fullName() : null;

        List<PlanAssignment> assignments = planAssignmentRepository.findByPlanIdOrderBySortOrderAscIdAsc(p.getId());
        if (assignments.isEmpty()) {
            return PlanResponse.from(p, createdByName, approvedByName, 0, PlanProgress.EMPTY, List.of());
        }

        var restIds = assignments.stream().map(PlanAssignment::getRestaurantId).distinct().toList();
        var inspectorIds = assignments.stream().map(PlanAssignment::getInspectorId).distinct().toList();
        var templateIds = assignments.stream().map(PlanAssignment::getTemplateId).filter(Objects::nonNull).distinct().toList();
        var groupIds = assignments.stream().flatMap(a -> a.getTopicGroupIds().stream()).distinct().toList();
        var groups = criteriaLookupApi.findGroups(groupIds);
        var inspectionIds = assignments.stream().map(PlanAssignment::getInspectionId).filter(Objects::nonNull).distinct().toList();

        Map<Long, OrgUnitRef> rests = orgUnitLookupApi.findRefs(restIds);
        Map<Long, UserSummary> inspectors = userAccountApi.findSummaries(inspectorIds);
        Map<Long, TemplateRef> templates = criteriaLookupApi.findTemplates(templateIds);
        Map<Long, Inspection> inspections = inspectionRepository.findAllById(inspectionIds).stream()
                .collect(Collectors.toMap(Inspection::getId, Function.identity()));

        Instant planStartInstant = p.getStartDate().atStartOfDay(BusinessDates.ZONE).toInstant();
        List<Finding> activeFindings = findingRepository.findByRestaurantIdInAndStatusIn(
                restIds,
                List.of(FindingStatus.OPEN, FindingStatus.CONFIRMED, FindingStatus.APPEALED,
                        FindingStatus.APPEAL_MEETING, FindingStatus.REMEDIATING, FindingStatus.PENDING_VERIFICATION)
        );
        Map<Long, Long> priorUnresolvedCountByRest = activeFindings.stream()
                .filter(f -> f.getCreatedAt() != null && f.getCreatedAt().isBefore(planStartInstant))
                .collect(Collectors.groupingBy(Finding::getRestaurantId, Collectors.counting()));

        Map<Long, String> issues = p.getStatus() == PlanStatus.APPROVED
                ? Map.of() : assignmentChecker.issues(p.getInspectionKind(), assignments);

        List<PlanAssignmentResponse> list = assignments.stream().map(a -> {
            OrgUnitRef r = rests.get(a.getRestaurantId());
            UserSummary ins = inspectors.get(a.getInspectorId());
            TemplateRef tpl = a.getTemplateId() != null ? templates.get(a.getTemplateId()) : null;
            List<Long> topicIds = List.copyOf(a.getTopicGroupIds());
            List<String> topicNames = topicIds.stream().map(gid -> groups.containsKey(gid) ? groups.get(gid).name() : "#" + gid).toList();
            Inspection insp = a.getInspectionId() != null ? inspections.get(a.getInspectionId()) : null;
            int priorCount = priorUnresolvedCountByRest.getOrDefault(a.getRestaurantId(), 0L).intValue();

            return new PlanAssignmentResponse(
                    a.getId(),
                    a.getRestaurantId(),
                    r != null ? r.code() : null,
                    r != null ? r.name() : null,
                    a.getInspectorId(),
                    ins != null ? ins.fullName() : null,
                    a.getTemplateId(),
                    tpl != null ? tpl.name() : null,
                    a.getScheduledDate(),
                    a.getInspectionId(),
                    insp != null ? insp.getCode() : null,
                    insp != null ? insp.getStatus() : null,
                    priorCount,
                    topicIds,
                    topicNames,
                    List.copyOf(a.getCriterionIds()),
                    a.getDeadline(),
                    issues.get(a.getId())
            );
        }).toList();

        return PlanResponse.from(p, createdByName, approvedByName, list.size(),
                planProgressService.progressOf(List.of(id)).getOrDefault(id, PlanProgress.EMPTY), list);
    }

    public PriorFindingsWarning getRestaurantWarning(Long restaurantId, LocalDate beforeDate) {
        LocalDate cutOff = beforeDate != null ? beforeDate : BusinessDates.today(clock);
        Instant cutOffInstant = cutOff.atStartOfDay(BusinessDates.ZONE).toInstant();

        OrgUnitRef rest = orgUnitLookupApi.findRefs(List.of(restaurantId)).get(restaurantId);
        String rCode = rest != null ? rest.code() : ("#" + restaurantId);
        String rName = rest != null ? rest.name() : ("Nhà hàng #" + restaurantId);

        List<Finding> findings = findingRepository.findByRestaurantIdAndStatusIn(
                restaurantId,
                List.of(FindingStatus.OPEN, FindingStatus.CONFIRMED, FindingStatus.APPEALED,
                        FindingStatus.APPEAL_MEETING, FindingStatus.REMEDIATING, FindingStatus.PENDING_VERIFICATION)
        );

        List<Finding> priorFindings = findings.stream()
                .filter(f -> f.getCreatedAt() != null && f.getCreatedAt().isBefore(cutOffInstant))
                .toList();

        int unverified = (int) priorFindings.stream()
                .filter(f -> f.getStatus() == FindingStatus.PENDING_VERIFICATION)
                .count();

        var critIds = priorFindings.stream().map(Finding::getCriterionId).distinct().toList();
        Map<Long, CriterionRef> critMap = criteriaLookupApi.findCriteria(critIds);

        List<String> details = priorFindings.stream().map(f -> {
            CriterionRef c = critMap.get(f.getCriterionId());
            String critName = c != null ? c.name() : ("Tiêu chí #" + f.getCriterionId());
            return String.format("[%s] %s (%s) - Hạn: %s",
                    f.getRiskLevelCode(), critName, f.getStatus(), f.getDeadlineDate());
        }).toList();

        return new PriorFindingsWarning(restaurantId, rCode, rName, unverified, priorFindings.size(), details);
    }

    public List<PlanAssignmentRequest> getCopyableAssignments(Long sourcePlanId) {
        if (!planRepository.existsById(sourcePlanId)) {
            throw new NotFoundException("Không tìm thấy kế hoạch nguồn #" + sourcePlanId);
        }
        // Kế hoạch chỉ giao hạn hoàn thành → dòng sao chép không mang ngày kiểm tra cụ thể
        return planAssignmentRepository.findByPlanId(sourcePlanId).stream()
                .map(a -> new PlanAssignmentRequest(a.getRestaurantId(), a.getInspectorId(), a.getTemplateId(), null,
                        List.copyOf(a.getTopicGroupIds()), List.copyOf(a.getCriterionIds())))
                .toList();
    }

    /**
     * Lịch đã có của các chuyên viên trong khoảng ngày (để cảnh báo trùng lịch khi lập kế hoạch).
     * Lấy từ dòng phân công của mọi kế hoạch chưa bị từ chối; phiếu đột xuất không có ngày dự kiến nên không tính.
     */
    public List<vn.ksvh.qc.inspection.dto.InspectorScheduleItem> inspectorSchedule(LocalDate from, LocalDate to, Long excludePlanId) {
        if (to.isBefore(from)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, "Ngày kết thúc phải sau hoặc bằng ngày bắt đầu");
        }
        if (from.plusDays(366).isBefore(to)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, "Chỉ xem lịch tối đa 1 năm");
        }
        List<PlanAssignment> rows = planAssignmentRepository.findScheduled(from, to, excludePlanId);
        Map<Long, InspectionPlan> plans = planRepository.findAllById(rows.stream().map(PlanAssignment::getPlanId).distinct().toList())
                .stream().collect(Collectors.toMap(InspectionPlan::getId, Function.identity()));
        Map<Long, OrgUnitRef> rests = orgUnitLookupApi.findRefs(rows.stream().map(PlanAssignment::getRestaurantId).distinct().toList());
        return rows.stream().map(a -> {
            InspectionPlan plan = plans.get(a.getPlanId());
            OrgUnitRef rest = rests.get(a.getRestaurantId());
            return new vn.ksvh.qc.inspection.dto.InspectorScheduleItem(a.getInspectorId(), a.getScheduledDate(), a.getPlanId(),
                    plan != null ? plan.getPlanCode() : null, a.getRestaurantId(), rest != null ? rest.name() : null);
        }).toList();
    }
}
