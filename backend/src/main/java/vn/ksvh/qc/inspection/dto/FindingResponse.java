package vn.ksvh.qc.inspection.dto;

import vn.ksvh.qc.inspection.domain.AppealConclusion;
import vn.ksvh.qc.inspection.domain.Finding;
import vn.ksvh.qc.inspection.domain.FindingStatus;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public record FindingResponse(
        Long id,
        Long inspectionId,
        String inspectionCode,
        Long inspectionItemId,
        Long restaurantId,
        String restaurantName,
        Long criterionId,
        String criterionCode,
        String criterionName,
        short baseImpact,
        short effectiveImpact,
        int violationCount,
        int calculatedScore,
        String riskLevelCode,
        String riskLevelName,
        int remediationDays,
        LocalDate deadlineDate,
        FindingStatus status,
        String description,
        String evidenceUrls,
        String remediationPlan,
        LocalDate remediationTargetDate,
        String remediationEvidenceUrls,
        String remediationNote,
        String rootCause,
        String preventiveAction,
        /** true = mức M3, M4: phải ghi nguyên nhân và cách phòng tái diễn khi đánh dấu đã khắc phục. */
        boolean rootCauseRequired,
        Instant remediationSubmittedAt,
        String verificationComment,
        Long verifiedBy,
        String verifiedByName,
        Instant verifiedAt,
        String appealReason,
        String appealEvidenceUrls,
        Instant appealSubmittedAt,
        Long appealConcludedBy,
        String appealConcludedByName,
        AppealConclusion appealConclusion,
        Instant createdAt,
        int appealRound,
        List<AppealReviewResponse> appealReviews,
        List<FindingEventResponse> history,
        String inspectorName,
        String storeManagerName,
        String obmName,
        FindingAvatars avatars
) {
    public static FindingResponse from(Finding f, String inspectionCode, String restaurantName,
                                       String criterionCode, String criterionName,
                                       String verifiedByName, String appealConcludedByName) {
        return from(f, inspectionCode, restaurantName, criterionCode, criterionName, verifiedByName, appealConcludedByName, List.of(), List.of(), null, null, null, FindingAvatars.EMPTY);
    }

    public static FindingResponse from(Finding f, String inspectionCode, String restaurantName,
                                       String criterionCode, String criterionName,
                                       String verifiedByName, String appealConcludedByName,
                                       List<FindingEventResponse> history) {
        return from(f, inspectionCode, restaurantName, criterionCode, criterionName, verifiedByName, appealConcludedByName, history, List.of(), null, null, null, FindingAvatars.EMPTY);
    }

    public static FindingResponse from(Finding f, String inspectionCode, String restaurantName,
                                       String criterionCode, String criterionName,
                                       String verifiedByName, String appealConcludedByName,
                                       List<FindingEventResponse> history,
                                       List<AppealReviewResponse> appealReviews) {
        return from(f, inspectionCode, restaurantName, criterionCode, criterionName, verifiedByName, appealConcludedByName, history, appealReviews, null, null, null, FindingAvatars.EMPTY);
    }

    public static FindingResponse from(Finding f, String inspectionCode, String restaurantName,
                                       String criterionCode, String criterionName,
                                       String verifiedByName, String appealConcludedByName,
                                       List<FindingEventResponse> history,
                                       List<AppealReviewResponse> appealReviews,
                                       String inspectorName, String storeManagerName, String obmName,
                                       FindingAvatars avatars) {
        return new FindingResponse(
                f.getId(),
                f.getInspectionId(),
                inspectionCode,
                f.getInspectionItemId(),
                f.getRestaurantId(),
                restaurantName,
                f.getCriterionId(),
                criterionCode,
                criterionName,
                f.getBaseImpact(),
                f.getEffectiveImpact(),
                f.getViolationCount(),
                f.getCalculatedScore(),
                f.getRiskLevelCode(),
                f.getRiskLevelName(),
                f.getRemediationDays(),
                f.getDeadlineDate(),
                f.getStatus(),
                f.getDescription(),
                f.getEvidenceUrls(),
                f.getRemediationPlan(),
                f.getRemediationTargetDate(),
                f.getRemediationEvidenceUrls(),
                f.getRemediationNote(),
                f.getRootCause(),
                f.getPreventiveAction(),
                f.isRootCauseRequired(),
                f.getRemediationSubmittedAt(),
                f.getVerificationComment(),
                f.getVerifiedBy(),
                verifiedByName,
                f.getVerifiedAt(),
                f.getAppealReason(),
                f.getAppealEvidenceUrls(),
                f.getAppealSubmittedAt(),
                f.getAppealConcludedBy(),
                appealConcludedByName,
                f.getAppealConclusion(),
                f.getCreatedAt(),
                f.getAppealRound(),
                appealReviews != null ? appealReviews : List.of(),
                history != null ? history : List.of(),
                inspectorName,
                storeManagerName,
                obmName,
                avatars
        );
    }
}
