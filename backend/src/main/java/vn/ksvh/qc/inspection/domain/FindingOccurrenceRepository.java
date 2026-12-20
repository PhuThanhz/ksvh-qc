package vn.ksvh.qc.inspection.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;

/** Lần lỗi của lỗi đã được bỏ (DISMISSED) không tính tần suất nên mọi truy vấn đếm đều loại ra. */
public interface FindingOccurrenceRepository extends JpaRepository<FindingOccurrence, Long> {

    /** Thời điểm mọi lần lỗi đã ghi nhận của (nhà hàng, tiêu chí) – tần suất đếm từ bảng này. */
    @Query("""
            select o.occurredAt from FindingOccurrence o
            where o.restaurantId = :restaurantId and o.criterionId = :criterionId
              and not exists (select 1 from Finding f where f.id = o.findingId and f.status = vn.ksvh.qc.inspection.domain.FindingStatus.DISMISSED)
            """)
    List<Instant> findOccurredAt(@Param("restaurantId") Long restaurantId, @Param("criterionId") Long criterionId);

    /** Lấy toàn bộ occurrence của các tiêu chí thuộc nhà hàng trong 1 lần query để tối ưu batch. */
    @Query("""
            select o from FindingOccurrence o
            where o.restaurantId = :restaurantId and o.criterionId in :criterionIds
              and not exists (select 1 from Finding f where f.id = o.findingId and f.status = vn.ksvh.qc.inspection.domain.FindingStatus.DISMISSED)
            """)
    List<FindingOccurrence> findByRestaurantIdAndCriterionIdIn(Long restaurantId, Collection<Long> criterionIds);

    /** Lấy toàn bộ lịch sử phát sinh tần suất lỗi của một nhà hàng, sắp xếp mới nhất trước. */
    @Query("""
            select o from FindingOccurrence o
            where o.restaurantId = :restaurantId
              and not exists (select 1 from Finding f where f.id = o.findingId and f.status = vn.ksvh.qc.inspection.domain.FindingStatus.DISMISSED)
            order by o.occurredAt desc
            """)
    List<FindingOccurrence> findByRestaurantIdOrderByOccurredAtDesc(Long restaurantId);

    /** Chỉ lấy các cặp (restaurantId, criterionId) có từ 2 lần lỗi trở lên để kiểm tra nâng mức ảnh hưởng, tránh quét toàn bộ lịch sử 1 lần lỗi. */
    @Query("""
            select o from FindingOccurrence o
            where (o.restaurantId, o.criterionId) in (
                select o2.restaurantId, o2.criterionId
                from FindingOccurrence o2
                group by o2.restaurantId, o2.criterionId
                having count(o2) >= 2
            )
              and not exists (select 1 from Finding f where f.id = o.findingId and f.status = vn.ksvh.qc.inspection.domain.FindingStatus.DISMISSED)
            """)
    List<FindingOccurrence> findAllForMultiViolationPairs();

    boolean existsByFindingId(Long findingId);
}
