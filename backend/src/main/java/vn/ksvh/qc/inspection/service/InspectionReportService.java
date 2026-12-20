package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.api.InspectionReport;
import vn.ksvh.qc.inspection.api.InspectionReport.FailedItem;
import vn.ksvh.qc.inspection.api.InspectionReportApi;
import vn.ksvh.qc.inspection.domain.Finding;
import vn.ksvh.qc.inspection.domain.FindingRepository;
import vn.ksvh.qc.inspection.domain.FindingStatus;
import vn.ksvh.qc.inspection.domain.ItemResult;
import vn.ksvh.qc.inspection.dto.InspectionResponse;

import java.util.Arrays;
import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
class InspectionReportService implements InspectionReportApi {

    private final InspectionQueryService queries;
    private final FindingRepository findings;

    @Override
    public InspectionReport getReport(Long inspectionId) {
        InspectionResponse i = queries.toResponse(queries.load(inspectionId));
        Set<Long> dismissedItemIds = findings.findByInspectionId(inspectionId).stream()
                .filter(f -> f.getStatus() == FindingStatus.DISMISSED)
                .map(Finding::getInspectionItemId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        List<FailedItem> failed = i.items().stream()
                .filter(it -> it.result() == ItemResult.FAIL)
                .map(it -> new FailedItem(it.criterionCode(), it.criterionName(), it.groupName(), it.baseImpact(),
                        it.comment(), splitKeys(it.evidenceUrls()), dismissedItemIds.contains(it.id())))
                .toList();
        String topics = String.join(", ", i.topicNames());
        return new InspectionReport(i.code(), i.status().name(), i.inspectionType().name(), i.inspectionMode().name(),
                i.restaurantName(), i.templateName() != null ? i.templateName() : topics.isEmpty() ? null : topics,
                i.inspectorName(), i.locationStatus() != null ? i.locationStatus().name() : null, i.checkinDistanceM(),
                i.createdAt(), i.checkinAt(), i.submittedAt(),
                i.totalCriteria(), i.passedCriteria(), i.failedCriteria(), i.naCriteria(),
                i.submittedAt() != null ? i.adjustedComplianceScore() : null,
                i.totalRiskScore(), i.maxRiskLevel(), i.notes(), failed);
    }

    private static List<String> splitKeys(String raw) {
        return raw == null ? List.of() : Arrays.stream(raw.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
    }
}
