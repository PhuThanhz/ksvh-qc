package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.inspection.api.InspectionReadAccessApi;
import vn.ksvh.qc.inspection.domain.Finding;
import vn.ksvh.qc.inspection.domain.FindingRepository;
import vn.ksvh.qc.inspection.domain.InspectionRepository;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.NotFoundException;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
class InspectionReadAccessService implements InspectionReadAccessApi {

    private final InspectionRepository inspections;
    private final FindingRepository findings;
    private final InspectionAccess access;

    @Override
    public void requireInspectionReadable(Long inspectionId, CurrentUser user) {
        access.requireRead(inspections.findById(inspectionId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu kiểm tra")), user);
    }

    @Override
    public void requireFindingReadable(Long findingId, CurrentUser user) {
        Finding finding = findings.findById(findingId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy lỗi vi phạm"));
        requireInspectionReadable(finding.getInspectionId(), user);
    }
}
