package vn.ksvh.qc.inspection.domain;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import jakarta.persistence.LockModeType;

public interface FindingRepository extends JpaRepository<Finding, Long>, JpaSpecificationExecutor<Finding> {
    List<Finding> findByInspectionId(Long inspectionId);

    /** Đọc lỗi kèm khoá dòng (SELECT ... FOR UPDATE): các giao dịch cùng sửa một lỗi chạy tuần tự. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Finding f where f.id = :id")
    Optional<Finding> findByIdForUpdate(@Param("id") Long id);

    /** Khoá nhiều lỗi theo thứ tự id tăng dần để hai giao dịch không khoá chéo nhau (deadlock). */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Finding f where f.id in :ids order by f.id")
    List<Finding> findAllByIdForUpdate(@Param("ids") Collection<Long> ids);

    /** Lỗi còn phải khắc phục mà hạn đã qua (dùng cho job quá hạn). */
    List<Finding> findByStatusInAndDeadlineDateBefore(Collection<FindingStatus> statuses, LocalDate date);

    /**
     * Lỗi sắp đến hạn vào đúng ngày (dùng cho job nhắc trước 1 ngày). Bỏ lỗi vừa quá hạn trong [start, end):
     * lỗi đó đã có tin quá hạn kèm hạn mới trong cùng buổi sáng.
     */
    @Query("""
            select f from Finding f where f.status in :statuses and f.deadlineDate = :deadline
              and not exists (select 1 from FindingEvent e where e.findingId = f.id and e.action = 'OVERDUE'
                  and e.createdAt >= :start and e.createdAt < :end)
            order by f.id
            """)
    List<Finding> findDueExcludingOverdue(Collection<FindingStatus> statuses, LocalDate deadline, Instant start, Instant end);

    @Query("""
            select f.restaurantId, count(f) from Finding f, Inspection i
            where f.inspectionId = i.id and f.status = 'OPEN' and i.submittedAt <= :cutoff
            group by f.restaurantId order by f.restaurantId
            """)
    List<Object[]> countAwaitingResponseByRestaurant(Instant cutoff);

    @Modifying
    @Query(value = """
            INSERT INTO finding_response_reminders (restaurant_id, reminder_date) VALUES (:restaurantId, :date)
            ON CONFLICT DO NOTHING
            """, nativeQuery = true)
    int claimResponseReminder(Long restaurantId, LocalDate date);

    @Query("""
            select f.restaurantId, count(f) from Finding f, Inspection i
            where f.inspectionId = i.id and i.submittedAt is not null and f.status in :statuses
              and exists (select 1 from FindingEvent e where e.findingId = f.id and e.action = 'OVERDUE'
                  and e.createdAt >= :start and e.createdAt < :end)
            group by f.restaurantId
            """)
    List<Object[]> countSubmittedOverdueByRestaurant(Collection<FindingStatus> statuses, Instant start, Instant end);

    @Query("""
            select f.restaurantId, count(f) from Finding f, Inspection i
            where f.inspectionId = i.id and i.submittedAt is not null and f.status in :statuses
              and f.deadlineDate = :deadline
              and not exists (select 1 from FindingEvent e where e.findingId = f.id and e.action = 'OVERDUE'
                  and e.createdAt >= :start and e.createdAt < :end)
            group by f.restaurantId
            """)
    List<Object[]> countSubmittedDueByRestaurant(Collection<FindingStatus> statuses, LocalDate deadline, Instant start, Instant end);

    List<Finding> findByRestaurantId(Long restaurantId);
    List<Finding> findByRestaurantIdAndStatus(Long restaurantId, FindingStatus status);
    List<Finding> findByRestaurantIdAndStatusIn(Long restaurantId, Collection<FindingStatus> statuses);
    List<Finding> findByRestaurantIdInAndStatusIn(Collection<Long> restaurantIds, Collection<FindingStatus> statuses);
    List<Finding> findByStatusIn(Collection<FindingStatus> statuses);

    /** Tổng hợp điểm rủi ro và mức rủi ro cao nhất cho nhiều phiếu trong 1 query duy nhất.
     * Chỉ tính các lỗi hợp lệ (loại trừ các lỗi đã DISMISSED do khiếu nại thành công). */
    @Query("select f.inspectionId, coalesce(sum(f.calculatedScore), 0), max(f.riskLevelCode) " +
           "from Finding f where f.status <> 'DISMISSED' and f.inspectionId in :inspectionIds group by f.inspectionId")
    List<Object[]> findRiskSummariesByInspectionIds(@Param("inspectionIds") Collection<Long> inspectionIds);
}
