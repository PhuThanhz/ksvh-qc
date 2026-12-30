package vn.ksvh.qc.inspection.service.finding;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.api.event.FindingAppealedEvent;
import vn.ksvh.qc.inspection.config.InspectionProperties;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.AppealReviewersAddRequest;
import vn.ksvh.qc.inspection.dto.CandidateReviewerResponse;
import vn.ksvh.qc.inspection.dto.FindingResponse;
import vn.ksvh.qc.inspection.service.InspectionAccess;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import java.time.Clock;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/**
 * Hội đồng thẩm định khiếu nại (DOMAIN_SPEC §5.3): hệ thống tự chọn OBM phụ trách nhà hàng và Trưởng nhóm KSVH;
 * Trưởng nhóm / Quản lý KSVH mời thêm người khi khiếu nại còn đang xét.
 */
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class AppealPanelService {

    private final FindingLifecycle lifecycle;
    private final AppealReviewRepository appealReviewRepository;
    private final FindingEventRepository eventRepository;
    private final InspectionPlanRepository planRepository;
    private final OrgUnitLookupApi orgUnitLookupApi;
    private final UserAccountApi userAccountApi;
    private final InspectionAccess access;
    private final InspectionProperties properties;
    private final Clock clock;
    private final ApplicationEventPublisher eventPublisher;

    /** Cho Cửa hàng trưởng biết trước ai sẽ xét khiếu nại. */
    public List<CandidateReviewerResponse> preview(Long findingId, CurrentUser user) {
        Finding f = lifecycle.load(findingId);
        access.requireStoreManager(f.getRestaurantId(), user);
        return defaultPanel(f).stream().map(AppealPanelService::toResponse).toList();
    }

    /** Lập hội đồng mặc định khi Cửa hàng trưởng gửi khiếu nại; trả về id người thẩm định để báo tin. */
    @Transactional
    public List<Long> createDefaultPanel(Finding f) {
        List<UserSummary> panel = defaultPanel(f);
        saveReviews(f, panel);
        return panel.stream().map(UserSummary::id).toList();
    }

    /** Người có thể mời thêm: KSVH hoặc OBM của nhà hàng, trừ người đã chấm, CHT và người đã có trong hội đồng. */
    public List<CandidateReviewerResponse> candidates(Long findingId, CurrentUser user) {
        Finding f = lifecycle.load(findingId);
        access.requireRead(lifecycle.inspectionOf(f), user);
        return eligibleToAdd(f).values().stream()
                .map(AppealPanelService::toResponse)
                .sorted(Comparator.comparing(CandidateReviewerResponse::ksvhRep).reversed()
                        .thenComparing(CandidateReviewerResponse::fullName))
                .toList();
    }

    @Transactional
    public FindingResponse addReviewers(Long findingId, AppealReviewersAddRequest req, CurrentUser user) {
        // Khoá dòng lỗi như lúc gửi ý kiến: không thêm người vào khiếu nại vừa được chốt bởi ý kiến cuối cùng.
        Finding f = lifecycle.loadForUpdate(findingId);
        access.requireRead(lifecycle.inspectionOf(f), user);
        lifecycle.requireStatus(f, "Chỉ thêm được người thẩm định khi khiếu nại đang xét", FindingStatus.APPEALED);

        Set<Long> ids = new LinkedHashSet<>(req.reviewerIds());
        int max = properties.maxAppealReviewers();
        List<AppealReview> current = currentReviews(f);
        if (current.size() + ids.size() > max) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                    "Mỗi khiếu nại có tối đa %d người thẩm định".formatted(max));
        }
        Map<Long, UserSummary> eligible = eligibleToAdd(f);
        if (!eligible.keySet().containsAll(ids)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                    "Có người không thể thẩm định khiếu nại này hoặc đã có trong danh sách");
        }

        List<UserSummary> added = ids.stream().map(eligible::get).toList();
        // Dữ liệu cũ có khiếu nại chưa có ai thẩm định: vẫn phải có đại diện Phòng KSVH (PDF s.12).
        if (current.stream().noneMatch(AppealReview::isKsvhRep) && added.stream().noneMatch(AppealReviewerPolicy::isKsvhReviewer)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED, "Cần ít nhất một người của Phòng KSVH");
        }
        saveReviews(f, added);
        String names = added.stream().map(UserSummary::fullName).collect(Collectors.joining(", "));
        eventRepository.save(new FindingEvent(f.getId(), FindingEventAction.APPEAL_REVIEWERS_ADDED,
                f.getStatus(), f.getStatus(), user.id(), "Mời thêm: " + names, clock.instant()));
        FindingResponse res = lifecycle.save(f);
        eventPublisher.publishEvent(new FindingAppealedEvent(f.getId(), f.getInspectionId(), f.getRestaurantId(),
                res.restaurantName(), res.criterionName(), List.copyOf(ids)));
        return res;
    }

    private List<UserSummary> defaultPanel(Finding f) {
        OrgUnitRef restaurant = restaurantOf(f);
        Set<Long> excluded = excludedIds(f, restaurant);

        Long obmId = restaurant == null ? null : restaurant.obmUserId();
        UserSummary obm = obmId == null || excluded.contains(obmId) ? null
                : userAccountApi.findSummaries(List.of(obmId)).get(obmId);
        if (obm == null || !obm.active() || !obm.hasRole(RoleCodes.OBM)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                    "Nhà hàng chưa có OBM phụ trách nên chưa gửi được khiếu nại. Vui lòng liên hệ Phòng KSVH.");
        }
        excluded.add(obm.id());
        return List.of(obm, pickLead(f, excluded));
    }

    /** Ưu tiên Trưởng nhóm đã lập kế hoạch / tạo phiếu; không có thì lấy Trưởng nhóm khác đang hoạt động. */
    private UserSummary pickLead(Finding f, Set<Long> excluded) {
        Inspection ins = lifecycle.inspectionOf(f);
        Map<Long, UserSummary> leads = new TreeMap<>();
        userAccountApi.findActiveUsersByRoleIn(List.of(RoleCodes.KSVH_LEAD)).stream()
                .filter(u -> !excluded.contains(u.id()))
                .forEach(u -> leads.put(u.id(), u));
        if (leads.isEmpty()) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                    "Chưa có Trưởng nhóm KSVH để xét khiếu nại. Vui lòng liên hệ Phòng KSVH.");
        }
        Long planOwner = ins.getPlanId() == null ? null
                : planRepository.findById(ins.getPlanId()).map(InspectionPlan::getCreatedBy).orElse(null);
        return Stream.of(planOwner, ins.getCreatedBy())
                .filter(Objects::nonNull)
                .map(leads::get)
                .filter(Objects::nonNull)
                .findFirst()
                .orElseGet(() -> leads.values().iterator().next());
    }

    private Map<Long, UserSummary> eligibleToAdd(Finding f) {
        OrgUnitRef restaurant = restaurantOf(f);
        Set<Long> excluded = excludedIds(f, restaurant);
        currentReviews(f).forEach(r -> excluded.add(r.getReviewerId()));
        Long obmId = restaurant == null ? null : restaurant.obmUserId();

        List<String> roles = new ArrayList<>(AppealReviewerPolicy.KSVH_REVIEWER_ROLES);
        roles.add(RoleCodes.OBM);
        return userAccountApi.findActiveUsersByRoleIn(roles).stream()
                .filter(u -> !excluded.contains(u.id()))
                .filter(u -> AppealReviewerPolicy.isKsvhReviewer(u) || Objects.equals(u.id(), obmId))
                .collect(Collectors.toMap(UserSummary::id, u -> u, (a, b) -> a, LinkedHashMap::new));
    }

    /** Người đã chấm lỗi, người vừa nghiệm thu chưa đạt và Cửa hàng trưởng khiếu nại không được tự thẩm định. */
    private Set<Long> excludedIds(Finding f, OrgUnitRef restaurant) {
        Set<Long> excluded = new HashSet<>();
        excluded.add(lifecycle.inspectionOf(f).getInspectorId());
        if (f.getVerifiedBy() != null) {
            excluded.add(f.getVerifiedBy());
        }
        if (restaurant != null && restaurant.storeManagerUserId() != null) {
            excluded.add(restaurant.storeManagerUserId());
        }
        return excluded;
    }

    private void saveReviews(Finding f, List<UserSummary> reviewers) {
        appealReviewRepository.saveAllAndFlush(reviewers.stream().map(u -> {
            AppealReview review = new AppealReview();
            review.setFindingId(f.getId());
            review.setReviewerId(u.id());
            review.setKsvhRep(AppealReviewerPolicy.isKsvhReviewer(u));
            review.setVerdict(AppealVerdict.PENDING);
            review.setAppealRound(f.getAppealRound());
            return review;
        }).toList());
    }

    private List<AppealReview> currentReviews(Finding f) {
        return appealReviewRepository.findByFindingIdAndAppealRoundOrderByCreatedAtAsc(f.getId(), f.getAppealRound());
    }

    private OrgUnitRef restaurantOf(Finding f) {
        return orgUnitLookupApi.findRefs(List.of(f.getRestaurantId())).get(f.getRestaurantId());
    }

    private static CandidateReviewerResponse toResponse(UserSummary u) {
        return new CandidateReviewerResponse(u.id(), u.username(), u.fullName(),
                AppealReviewerPolicy.isKsvhReviewer(u), u.roles());
    }
}
