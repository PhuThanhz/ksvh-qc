package vn.ksvh.qc.inspection.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;

public interface InspectionItemRepository extends JpaRepository<InspectionItem, Long> {
    List<InspectionItem> findByInspectionIdOrderBySortOrderAsc(Long inspectionId);

    /** Các dòng nghiệm thu (lỗi + phiếu) thuộc phiếu kiểm tra khắc phục còn mở (chưa gửi, chưa huỷ). */
    @Query("""
            select ii from InspectionItem ii join fetch ii.inspection i
            where ii.findingId in :findingIds
              and i.inspectionType = vn.ksvh.qc.inspection.domain.InspectionKind.VERIFICATION
              and i.status in (vn.ksvh.qc.inspection.domain.InspectionStatus.ASSIGNED,
                               vn.ksvh.qc.inspection.domain.InspectionStatus.IN_PROGRESS)
            """)
    List<InspectionItem> findInOpenVerifications(@Param("findingIds") Collection<Long> findingIds);

    /** Tổng hợp số lượng và trọng số tiêu chí theo kết quả cho nhiều phiếu chấm trong 1 query, tránh tải toàn bộ InspectionItem entity khi hiển thị danh sách. */
    @Query("""
            select ii.inspection.id,
                   count(ii),
                   sum(case when ii.result = vn.ksvh.qc.inspection.domain.ItemResult.PASS then 1 else 0 end),
                   sum(case when ii.result = vn.ksvh.qc.inspection.domain.ItemResult.FAIL then 1 else 0 end),
                   sum(case when ii.result = vn.ksvh.qc.inspection.domain.ItemResult.NA then 1 else 0 end),
                   sum(case when ii.result = vn.ksvh.qc.inspection.domain.ItemResult.PASS then ii.baseImpact else 0 end),
                   sum(case when ii.result = vn.ksvh.qc.inspection.domain.ItemResult.FAIL then ii.baseImpact else 0 end)
            from InspectionItem ii
            where ii.inspection.id in :inspectionIds
            group by ii.inspection.id
            """)
    List<Object[]> summarizeByInspectionIds(@Param("inspectionIds") Collection<Long> inspectionIds);

    /** [inspectionId, tổng trọng số tiêu chí Không đạt đã được huỷ lỗi sau khiếu nại] – để tính điểm tuân thủ sau khiếu nại. */
    @Query("""
            select ii.inspection.id, sum(ii.baseImpact)
            from InspectionItem ii
            where ii.inspection.id in :inspectionIds
              and ii.result = vn.ksvh.qc.inspection.domain.ItemResult.FAIL
              and exists (select f.id from Finding f where f.inspectionItemId = ii.id
                          and f.status = vn.ksvh.qc.inspection.domain.FindingStatus.DISMISSED)
            group by ii.inspection.id
            """)
    List<Object[]> sumDismissedWeightByInspectionIds(@Param("inspectionIds") Collection<Long> inspectionIds);
}
