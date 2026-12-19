package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;
import vn.ksvh.qc.inspection.api.event.InspectionSubmittedEvent;
import vn.ksvh.qc.inspection.domain.*;
import vn.ksvh.qc.inspection.dto.InspectionResponse;
import vn.ksvh.qc.inspection.dto.InspectionSubmitItemRequest;
import vn.ksvh.qc.inspection.dto.InspectionSubmitRequest;
import vn.ksvh.qc.media.api.EvidenceApi;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;

import java.time.Clock;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class InspectionVerificationService {

    private final InspectionRepository inspectionRepository;
    private final FindingRepository findingRepository;
    private final EvidenceApi evidenceApi;
    private final FindingService findingService;
    private final InspectionQueryService queryService;
    private final Clock clock;
    private final ApplicationEventPublisher eventPublisher;

    @Transactional
    public InspectionResponse submitVerification(Inspection inspection, InspectionSubmitRequest req, CurrentUser user) {
        Map<Long, InspectionSubmitItemRequest> submitByItem = new HashMap<>();
        Map<Long, InspectionSubmitItemRequest> submitByCriterion = new HashMap<>();
        for (InspectionSubmitItemRequest sub : req.items()) {
            if (sub.itemId() != null) {
                submitByItem.put(sub.itemId(), sub);
            }
            submitByCriterion.put(sub.criterionId(), sub);
        }

        Instant now = clock.instant();
        int failedCount = 0;

        List<Long> findingIds = inspection.getItems().stream()
                .map(InspectionItem::getFindingId)
                .filter(Objects::nonNull)
                .distinct()
                .toList();
        // Khoá các lỗi ngay trong giao dịch gửi phiếu: job quá hạn hoặc nghiệm thu lẻ (/findings/{id}/verify)
        // chạy đồng thời phải chờ, rồi kiểm tra lại trạng thái để không +1 tần suất hai lần / mở lại lỗi đã đóng.
        Map<Long, Finding> findingMap = findingIds.isEmpty() ? Map.of()
                : findingRepository.findAllByIdForUpdate(findingIds).stream()
                .collect(Collectors.toMap(Finding::getId, Function.identity()));
        requireAllPendingVerification(inspection, findingMap);

        for (InspectionItem item : inspection.getItems()) {
            InspectionSubmitItemRequest sub = item.getId() != null ? submitByItem.get(item.getId()) : null;
            if (sub == null) {
                sub = submitByCriterion.get(item.getCriterionId());
            }
            if (sub == null) {
                throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                        "Thiếu kết quả nghiệm thu cho tiêu chí '" + item.getCriterionName() + "'");
            }
            if (sub.result() != ItemResult.PASS && sub.result() != ItemResult.FAIL) {
                throw new BusinessException(ErrorCode.VALIDATION_FAILED,
                        "Kết quả nghiệm thu phải là Đạt (PASS) hoặc Không đạt (FAIL)");
            }

            String evidence = evidenceApi.requireUploaded(sub.evidenceUrls(), user.id());
            item.setResult(sub.result());
            item.setComment(StringUtils.hasText(sub.comment()) ? sub.comment().trim() : null);
            item.setEvidenceUrls(evidence);
            item.setEvaluatedAt(now);

            boolean passed = sub.result() == ItemResult.PASS;
            if (!passed) {
                failedCount++;
            }

            if (item.getFindingId() != null) {
                Finding f = findingMap.get(item.getFindingId());
                if (f != null) {
                    findingService.verifyInternal(f, passed, item.getComment(), user.id(), user.username());
                }
            }
        }

        inspection.setSubmittedAt(now);
        inspection.setCompletedAt(now);
        inspection.setStatus(InspectionStatus.COMPLETED);
        if (StringUtils.hasText(req.notes())) {
            inspection.setNotes(req.notes().trim());
        }

        InspectionResponse res = queryService.toResponse(inspectionRepository.saveAndFlush(inspection));
        eventPublisher.publishEvent(new InspectionSubmittedEvent(
                res.id(), res.code(), res.restaurantId(), res.restaurantName(), res.inspectorId(), failedCount, true
        ));
        return res;
    }

    /**
     * Mọi lỗi trong phiếu phải còn chờ nghiệm thu. Lỗi đã được xử lý ở nơi khác (quá hạn → vòng mới,
     * đã nghiệm thu lẻ) thì từ chối cả phiếu, không ghi gì: Chuyên viên/Quản lý huỷ phiếu này và tạo phiếu mới nếu cần.
     */
    private void requireAllPendingVerification(Inspection inspection, Map<Long, Finding> findingMap) {
        List<String> stale = inspection.getItems().stream()
                .filter(it -> it.getFindingId() != null)
                .filter(it -> {
                    Finding f = findingMap.get(it.getFindingId());
                    return f == null || f.getStatus() != FindingStatus.PENDING_VERIFICATION;
                })
                .map(InspectionItem::getCriterionName)
                .toList();
        if (!stale.isEmpty()) {
            throw new BusinessException(ErrorCode.FINDING_INVALID_STATE,
                    ("Không thể gửi phiếu nghiệm thu: lỗi của %s không còn ở trạng thái chờ nghiệm thu "
                            + "(đã được nghiệm thu hoặc đã quá hạn chuyển sang vòng khắc phục mới). "
                            + "Vui lòng huỷ phiếu này và tạo phiếu kiểm tra khắc phục mới nếu cần.")
                            .formatted(String.join(", ", stale)));
        }
    }
}
