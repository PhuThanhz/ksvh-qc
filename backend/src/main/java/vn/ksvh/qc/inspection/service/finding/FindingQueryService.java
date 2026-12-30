package vn.ksvh.qc.inspection.service.finding;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.ksvh.qc.criteria.api.CriteriaLookupApi;
import vn.ksvh.qc.criteria.api.CriterionRef;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.*;
import vn.ksvh.qc.inspection.service.InspectionAccess;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.NotFoundException;
import vn.ksvh.qc.shared.util.BusinessDates;
import vn.ksvh.qc.shared.web.PageResponse;
import vn.ksvh.qc.shared.web.SortKeys;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import java.time.Clock;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FindingQueryService {

    private final FindingRepository findingRepository;
    private final InspectionRepository inspectionRepository;
    private final AppealReviewRepository appealReviewRepository;
    private final OrgUnitLookupApi orgUnitLookupApi;
    private final CriteriaLookupApi criteriaLookupApi;
    private final UserAccountApi userAccountApi;
    private final InspectionAccess access;
    private final FindingLifecycle lifecycle;
    private final Clock clock;

    private static final SortKeys<Finding> SORT_KEYS = new SortKeys<Finding>()
            .fields("createdAt", "deadlineDate", "calculatedScore", "riskLevelCode")
            .rank("status", FindingStatus.class)
            .sql("restaurantName", String.class, "(select o.name from org_units o where o.id = ?)", "restaurantId")
            .sql("criterionName", String.class, "(select c.name from criteria c where c.id = ?)", "criterionId")
            .sql("inspectorName", String.class,
                    "(select u.full_name from inspections i join users u on u.id = i.inspector_id where i.id = ?)", "inspectionId");

    public PageResponse<FindingResponse> search(String keyword, Long restaurantId, Long inspectionId, FindingStatus status, FindingFocus focus,
                                                Pageable pageable, CurrentUser user) {
        Specification<Finding> spec = Specification.unrestricted();
        Specification<Finding> scope = access.canReadAll(user) ? null
                : access.findingScope(user, inspectionRepository.findIdsByInspectorId(user.id()));
        if (scope != null) {
            spec = spec.and(scope);
        }
        if (StringUtils.hasText(keyword)) {
            String kw = "%" + keyword.trim().toLowerCase(Locale.ROOT) + "%";
            spec = spec.and((root, q, cb) -> cb.or(
                    cb.like(cb.lower(root.get("description")), kw),
                    cb.like(cb.lower(root.get("riskLevelCode")), kw),
                    cb.like(cb.lower(root.get("appealReason")), kw),
                    cb.like(cb.lower(root.get("remediationPlan")), kw),
                    cb.like(cb.lower(root.get("remediationNote")), kw)
            ));
        }
        if (restaurantId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("restaurantId"), restaurantId));
        }
        if (inspectionId != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("inspectionId"), inspectionId));
        }
        if (status != null) {
            spec = spec.and((root, q, cb) -> cb.equal(root.get("status"), status));
        }
        if (focus != null) {
            spec = spec.and(focusSpec(focus));
        }

        var page = SORT_KEYS.search(spec, pageable, findingRepository::findAll);
        return PageResponse.of(page, mapper(page.getContent()));
    }

    /**
     * Lỗi chưa xử lý xong của nhà hàng từ các phiếu khác, do bất kỳ ai ghi nhận: Chuyên viên cần biết đủ khi tới chấm,
     * nên quyền xét theo phiếu đang mở chứ không theo người ghi lỗi.
     */
    public List<FindingResponse> listPriorFindings(Long inspectionId, CurrentUser user) {
        Inspection inspection = inspectionRepository.findById(inspectionId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu kiểm tra"));
        access.requireRead(inspection, user);
        List<Finding> findings = findingRepository
                .findByRestaurantIdAndStatusIn(inspection.getRestaurantId(), InspectionAccess.OPEN_FINDING_STATUSES).stream()
                .filter(f -> !f.getInspectionId().equals(inspectionId))
                .sorted(Comparator.comparing(Finding::getRiskLevelCode, Comparator.nullsFirst(Comparator.naturalOrder())).reversed()
                        .thenComparing(Finding::getDeadlineDate, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(Finding::getId))
                .toList();
        return findings.stream().map(mapper(findings)).toList();
    }

    /** Nạp sẵn mọi dữ liệu liên quan của danh sách trong vài truy vấn, tránh truy vấn lặp theo từng lỗi. */
    private Function<Finding, FindingResponse> mapper(List<Finding> list) {
        var resIds = list.stream().map(Finding::getRestaurantId).distinct().toList();
        var critIds = list.stream().map(Finding::getCriterionId).distinct().toList();
        var insIds = list.stream().map(Finding::getInspectionId).distinct().toList();
        var findingIds = list.stream().map(Finding::getId).toList();

        List<AppealReview> allReviews = appealReviewRepository.findByFindingIdIn(findingIds);
        Map<Long, List<AppealReview>> reviewsByFinding = allReviews.stream()
                .collect(Collectors.groupingBy(AppealReview::getFindingId));

        Map<Long, OrgUnitRef> restaurants = orgUnitLookupApi.findRefs(resIds);
        Map<Long, CriterionRef> criteria = criteriaLookupApi.findCriteria(critIds);
        Map<Long, Inspection> inspections = inspectionRepository.findAllById(insIds).stream()
                .collect(Collectors.toMap(Inspection::getId, Function.identity()));

        var userIds = Stream.of(
                        list.stream().flatMap(f -> Stream.of(f.getVerifiedBy(), f.getAppealConcludedBy())),
                        allReviews.stream().map(AppealReview::getReviewerId),
                        inspections.values().stream().map(Inspection::getInspectorId),
                        restaurants.values().stream().flatMap(r -> Stream.of(r.storeManagerUserId(), r.obmUserId()))
                )
                .flatMap(Function.identity())
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        Map<Long, UserSummary> users = userAccountApi.findSummaries(userIds);

        return f -> {
            OrgUnitRef r = restaurants.get(f.getRestaurantId());
            CriterionRef c = criteria.get(f.getCriterionId());
            Inspection ins = inspections.get(f.getInspectionId());
            List<AppealReview> fReviews = reviewsByFinding.getOrDefault(f.getId(), List.of()).stream()
                    .filter(ar -> ar.getAppealRound() == f.getAppealRound())
                    .toList();
            List<AppealReviewResponse> arResponses = fReviews.stream()
                    .map(ar -> AppealReviewResponse.from(ar, FindingLifecycle.nameOf(users, ar.getReviewerId()),
                            FindingLifecycle.avatarOf(users, ar.getReviewerId())))
                    .toList();

            return FindingResponse.from(f,
                    ins != null ? ins.getCode() : null,
                    r != null ? r.name() : null,
                    c != null ? c.code() : null,
                    c != null ? c.name() : null,
                    FindingLifecycle.nameOf(users, f.getVerifiedBy()),
                    FindingLifecycle.nameOf(users, f.getAppealConcludedBy()),
                    List.of(),
                    arResponses,
                    ins != null ? FindingLifecycle.nameOf(users, ins.getInspectorId()) : null,
                    r != null ? FindingLifecycle.nameOf(users, r.storeManagerUserId()) : null,
                    r != null ? FindingLifecycle.nameOf(users, r.obmUserId()) : null,
                    FindingLifecycle.avatarsOf(users, f, ins, r)
            );
        };
    }

    private Specification<Finding> focusSpec(FindingFocus focus) {
        Specification<Finding> active = (root, q, cb) ->
                cb.not(root.get("status").in(FindingStatus.CLOSED, FindingStatus.DISMISSED));
        return switch (focus) {
            case ACTIVE -> active;
            case HIGH_RISK -> active.and((root, q, cb) -> root.get("riskLevelCode").in("M3", "M4"));
            case OVERDUE -> active.and((root, q, cb) -> {
                var overdueEvent = q.subquery(Long.class);
                var event = overdueEvent.from(FindingEvent.class);
                overdueEvent.select(event.get("id")).where(
                        cb.equal(event.get("findingId"), root.get("id")),
                        cb.equal(event.get("action"), FindingEventAction.OVERDUE));
                return cb.or(cb.lessThan(root.get("deadlineDate"), BusinessDates.today(clock)), cb.exists(overdueEvent));
            });
        };
    }

    public FindingResponse get(Long id, CurrentUser user) {
        Finding f = lifecycle.load(id);
        access.requireFindingRead(f, lifecycle.inspectionOf(f), user);
        return lifecycle.toResponse(f);
    }

    public List<FindingResponse> getPendingReviews(CurrentUser user) {
        List<Long> findingIds = appealReviewRepository.findPendingFindingIdsByReviewerId(user.id());
        if (findingIds.isEmpty()) {
            return List.of();
        }
        return findingRepository.findAllById(findingIds).stream()
                .filter(f -> f.getStatus() == FindingStatus.APPEALED)
                .map(lifecycle::toResponse)
                .toList();
    }

    public List<CandidateFindingResponse> listCandidatesForVerification(Long restaurantId, CurrentUser user) {
        List<Finding> list = findingRepository.findByRestaurantIdAndStatusIn(restaurantId,
                List.of(FindingStatus.PENDING_VERIFICATION));
        if (list.isEmpty()) {
            return List.of();
        }
        var insIds = list.stream().map(Finding::getInspectionId).distinct().toList();
        var critIds = list.stream().map(Finding::getCriterionId).distinct().toList();
        Map<Long, Inspection> insMap = inspectionRepository.findAllById(insIds).stream()
                .collect(Collectors.toMap(Inspection::getId, Function.identity()));
        Map<Long, CriterionRef> critMap = criteriaLookupApi.findCriteria(critIds);

        return list.stream().map(f -> {
            Inspection ins = insMap.get(f.getInspectionId());
            CriterionRef c = critMap.get(f.getCriterionId());
            return new CandidateFindingResponse(
                    f.getId(),
                    f.getInspectionId(),
                    ins != null ? ins.getCode() : null,
                    f.getCriterionId(),
                    c != null ? c.code() : ("C" + f.getCriterionId()),
                    c != null ? c.name() : ("Tiêu chí #" + f.getCriterionId()),
                    c != null ? c.groupName() : null,
                    f.getBaseImpact(),
                    f.getEffectiveImpact(),
                    f.getRiskLevelCode(),
                    f.getCalculatedScore(),
                    f.getStatus(),
                    f.getDescription(),
                    f.getEvidenceUrls(),
                    f.getRemediationPlan(),
                    f.getRemediationEvidenceUrls(),
                    f.getRemediationNote(),
                    f.getRemediationSubmittedAt(),
                    f.getDeadlineDate()
            );
        }).toList();
    }
}
