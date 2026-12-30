package vn.ksvh.qc.inspection.service.finding;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.ksvh.qc.inspection.api.event.AppealMeetingRequiredEvent;
import vn.ksvh.qc.inspection.api.event.FindingAppealConcludedEvent;
import vn.ksvh.qc.inspection.api.event.FindingAppealedEvent;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.AppealReviewRequest;
import vn.ksvh.qc.inspection.dto.FindingAppealRequest;
import vn.ksvh.qc.inspection.dto.FindingConcludeAppealRequest;
import vn.ksvh.qc.inspection.dto.FindingResponse;
import vn.ksvh.qc.inspection.service.InspectionAccess;
import vn.ksvh.qc.media.api.EvidenceApi;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.util.BusinessDates;

import java.time.Clock;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class FindingResponseService {

    private final FindingLifecycle lifecycle;
    private final AppealReviewRepository appealReviewRepository;
    private final FindingEventRepository eventRepository;
    private final AppealPanelService appealPanelService;
    private final InspectionAccess access;
    private final EvidenceApi evidenceApi;
    private final Clock clock;
    private final ApplicationEventPublisher eventPublisher;

    private static final DateTimeFormatter DATE_VN = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    @Transactional
    public FindingResponse confirm(Long id, CurrentUser user) {
        Finding f = lifecycle.load(id);
        access.requireStoreManager(f.getRestaurantId(), user);
        lifecycle.requireStatus(f, "Lỗi này không ở trạng thái chờ xác nhận", FindingStatus.OPEN);
        confirmOpen(f, null, user);
        return lifecycle.save(f);
    }

    @Transactional
    public int batchConfirm(List<Long> ids, String note, CurrentUser user) {
        if (ids == null || ids.isEmpty()) {
            return 0;
        }
        // Theo thứ tự phát sinh: các lỗi cùng tiêu chí xác nhận chung một đợt phải đếm lần 1, 2, 3…
        List<Finding> findings = lifecycle.loadAll(ids).stream().sorted(Comparator.comparing(Finding::getId)).toList();
        Set<Long> checkedRestaurants = new HashSet<>();
        int count = 0;
        for (Finding f : findings) {
            if (checkedRestaurants.add(f.getRestaurantId())) {
                access.requireStoreManager(f.getRestaurantId(), user);
            }
            if (f.getStatus() == FindingStatus.OPEN) {
                confirmOpen(f, note, user);
                count++;
            }
        }
        if (count > 0) {
            lifecycle.flushAll();
        }
        return count;
    }

    private void confirmOpen(Finding f, String note, CurrentUser user) {
        String oldLevel = f.getRiskLevelCode();
        int oldScore = f.getCalculatedScore();
        int oldDays = f.getRemediationDays();
        String riskNote = null;
        if (lifecycle.addOccurrenceOnce(f, OccurrenceSource.CONFIRMED)) {
            f.setDeadlineDate(deadlineAfterConfirm(f, oldDays));
            if (f.getCalculatedScore() != oldScore || !f.getRiskLevelCode().equals(oldLevel)) {
                riskNote = "Tính lại rủi ro khi ghi nhận: %d điểm (%s) → %d điểm (%s). Hạn khắc phục: %s".formatted(
                        oldScore, oldLevel, f.getCalculatedScore(), f.getRiskLevelCode(), f.getDeadlineDate().format(DATE_VN));
            }
        }
        String fullNote = Stream.of(StringUtils.hasText(note) ? note.trim() : null, riskNote)
                .filter(Objects::nonNull).collect(Collectors.joining("\n"));
        lifecycle.transition(f, FindingStatus.CONFIRMED, FindingEventAction.CONFIRMED, user, fullNote.isEmpty() ? null : fullNote);
    }

    /**
     * Mức không đổi số ngày thì giữ hạn cũ (tính từ ngày gửi phiếu). Mức nặng hơn: đủ số ngày mới kể từ hôm nay
     * nhưng không muộn hơn hạn cũ, để xác nhận chậm không được lợi. Mức nhẹ hơn: hạn cũ cộng phần ngày chênh.
     */
    private LocalDate deadlineAfterConfirm(Finding f, int oldDays) {
        LocalDate old = f.getDeadlineDate();
        int days = f.getRemediationDays();
        LocalDate fromToday = BusinessDates.today(clock).plusDays(days);
        if (old == null) {
            return fromToday;
        }
        if (days >= oldDays) {
            return old.plusDays(days - oldDays);
        }
        return fromToday.isBefore(old) ? fromToday : old;
    }

    @Transactional
    public FindingResponse appeal(Long id, FindingAppealRequest req, CurrentUser user) {
        Finding f = lifecycle.load(id);
        access.requireStoreManager(f.getRestaurantId(), user);
        lifecycle.requireStatus(f, "Lỗi này không ở trạng thái có thể khiếu nại", FindingStatus.OPEN);

        if (f.getAppealSubmittedAt() != null) {
            // Khiếu nại lại sau nghiệm thu chưa đạt: vòng mới, hội đồng và kết luận mới; ý kiến vòng cũ giữ nguyên trong DB.
            f.setAppealRound(f.getAppealRound() + 1);
            f.setAppealConclusion(null);
            f.setAppealConcludedBy(null);
        }
        List<Long> reviewerIds = appealPanelService.createDefaultPanel(f);

        f.setAppealReason(req.appealReason().trim());
        f.setAppealEvidenceUrls(evidenceApi.requireUploaded(req.appealEvidenceUrls(), user.id()));
        f.setAppealSubmittedAt(clock.instant());
        lifecycle.transition(f, FindingStatus.APPEALED, FindingEventAction.APPEALED, user, f.getAppealReason());
        FindingResponse res = lifecycle.save(f);
        eventPublisher.publishEvent(new FindingAppealedEvent(
                f.getId(), f.getInspectionId(), f.getRestaurantId(), res.restaurantName(), res.criterionName(), reviewerIds
        ));
        return res;
    }

    @Transactional
    public FindingResponse submitAppealReview(Long findingId, AppealReviewRequest req, CurrentUser user) {
        // Khoá dòng lỗi: hai người thẩm định cuối gửi cùng lúc phải chạy lần lượt, người sau thấy ý kiến người trước
        // và chốt kết luận. Không khoá thì mỗi bên đều thấy bên kia còn PENDING → lỗi kẹt mãi ở APPEALED.
        Finding f = lifecycle.loadForUpdate(findingId);
        lifecycle.requireStatus(f, "Lỗi này không ở trạng thái đang khiếu nại", FindingStatus.APPEALED);

        AppealReview review = appealReviewRepository
                .findByFindingIdAndReviewerIdAndAppealRound(f.getId(), user.id(), f.getAppealRound())
                .orElseThrow(() -> new BusinessException(ErrorCode.ACCESS_DENIED,
                        "Bạn không thuộc danh sách người thẩm định khiếu nại này"));

        if (review.getVerdict() != AppealVerdict.PENDING) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                    "Bạn đã gửi ý kiến thẩm định cho khiếu nại này");
        }

        review.setVerdict(req.verdict());
        review.setComment(StringUtils.hasText(req.comment()) ? req.comment().trim() : null);
        review.setReviewedAt(clock.instant());
        appealReviewRepository.save(review);

        String verdictText = req.verdict() == AppealVerdict.FINDING_VALID ? "Lỗi đúng (Giữ lỗi)" : "Lỗi sai (Bỏ lỗi)";
        String note = (review.isKsvhRep() ? "Đại diện KSVH: " : "Thẩm định viên: ") + verdictText
                + (review.getComment() != null ? " - " + review.getComment() : "");
        eventRepository.save(new FindingEvent(f.getId(), FindingEventAction.APPEAL_REVIEWED, f.getStatus(), f.getStatus(), user.id(), note, clock.instant()));

        List<AppealReview> allReviews = appealReviewRepository
                .findByFindingIdAndAppealRoundOrderByCreatedAtAsc(f.getId(), f.getAppealRound());
        boolean allFinished = allReviews.stream().allMatch(r -> r.getVerdict() != AppealVerdict.PENDING);

        if (allFinished) {
            boolean allInvalid = allReviews.stream().allMatch(r -> r.getVerdict() == AppealVerdict.FINDING_INVALID);
            boolean allValid = allReviews.stream().allMatch(r -> r.getVerdict() == AppealVerdict.FINDING_VALID);

            if (allInvalid) {
                f.setAppealConclusion(AppealConclusion.DISMISSED);
                f.setAppealConcludedBy(null);
                lifecycle.transition(f, FindingStatus.DISMISSED, FindingEventAction.APPEAL_DISMISSED, null,
                        "Hội đồng thẩm định đồng thuận bỏ lỗi (khiếu nại đúng)");
                lifecycle.completeInspectionIfDone(f.getInspectionId());
                FindingResponse finalRes = lifecycle.save(f);
                eventPublisher.publishEvent(new FindingAppealConcludedEvent(
                        f.getId(), f.getInspectionId(), f.getRestaurantId(), finalRes.restaurantName(), finalRes.criterionName(),
                        "DISMISSED", null, "Hội đồng thẩm định"
                ));
                return finalRes;
            } else if (allValid) {
                f.setAppealConclusion(AppealConclusion.UPHELD);
                f.setAppealConcludedBy(null);
                lifecycle.addOccurrenceOnce(f, OccurrenceSource.APPEAL_UPHELD);
                LocalDate today = BusinessDates.today(clock);
                LocalDate newDeadline = today.plusDays(f.getRemediationDays());
                f.setDeadlineDate(newDeadline);
                String deadlineNote = "Hạn khắc phục mới: " + newDeadline.format(DATE_VN);
                lifecycle.transition(f, FindingStatus.CONFIRMED, FindingEventAction.APPEAL_UPHELD, null,
                        "Hội đồng thẩm định đồng thuận giữ lỗi (khiếu nại sai). " + deadlineNote);
                lifecycle.completeInspectionIfDone(f.getInspectionId());
                FindingResponse finalRes = lifecycle.save(f);
                eventPublisher.publishEvent(new FindingAppealConcludedEvent(
                        f.getId(), f.getInspectionId(), f.getRestaurantId(), finalRes.restaurantName(), finalRes.criterionName(),
                        "UPHELD", null, "Hội đồng thẩm định"
                ));
                return finalRes;
            } else {
                lifecycle.transition(f, FindingStatus.APPEAL_MEETING, FindingEventAction.APPEAL_MEETING, null,
                        "Ý kiến thẩm định không đồng thuận -> Chuyển sang họp thống nhất (Quản lý KSVH chủ trì)");
                FindingResponse finalRes = lifecycle.save(f);
                eventPublisher.publishEvent(new AppealMeetingRequiredEvent(
                        f.getId(), f.getInspectionId(), f.getRestaurantId(), finalRes.restaurantName(), finalRes.criterionName()
                ));
                return finalRes;
            }
        }

        return lifecycle.save(f);
    }

    @Transactional
    public FindingResponse concludeAppeal(Long id, FindingConcludeAppealRequest req, CurrentUser user) {
        Finding f = lifecycle.load(id);
        lifecycle.requireStatus(f, "Chỉ có thể kết luận khiếu nại sau cuộc họp giải quyết bất đồng", FindingStatus.APPEAL_MEETING);
        f.setAppealConclusion(req.conclusion());
        f.setAppealConcludedBy(user.id());

        String note = req.meetingNotes().trim();
        if (req.conclusion() == AppealConclusion.UPHELD) {
            lifecycle.addOccurrenceOnce(f, OccurrenceSource.APPEAL_UPHELD);
            LocalDate today = BusinessDates.today(clock);
            LocalDate newDeadline = today.plusDays(f.getRemediationDays());
            f.setDeadlineDate(newDeadline);
            String deadlineNote = "Hạn khắc phục mới: " + newDeadline.format(DATE_VN);
            String fullNote = note + ". " + deadlineNote;
            lifecycle.transition(f, FindingStatus.CONFIRMED, FindingEventAction.APPEAL_UPHELD, user, fullNote);
        } else {
            lifecycle.transition(f, FindingStatus.DISMISSED, FindingEventAction.APPEAL_DISMISSED, user, note);
        }
        FindingResponse res = lifecycle.save(f);
        lifecycle.completeInspectionIfDone(f.getInspectionId());
        eventPublisher.publishEvent(new FindingAppealConcludedEvent(
                f.getId(), f.getInspectionId(), f.getRestaurantId(), res.restaurantName(), res.criterionName(),
                req.conclusion().name(), user.id(), user.username()
        ));
        eventPublisher.publishEvent(vn.ksvh.qc.shared.audit.AuditLogEvent.of(
                user.id(), user.username(), null,
                "APPEAL_CONCLUDE", "FINDING", "#" + f.getId(),
                "Kết luận họp khiếu nại lỗi #" + f.getId() + " (" + res.criterionName() + "): "
                        + (req.conclusion() == AppealConclusion.UPHELD ? "Giữ lỗi (Vi phạm)" : "Bỏ lỗi (Đạt)"),
                note
        ));
        return res;
    }
}
