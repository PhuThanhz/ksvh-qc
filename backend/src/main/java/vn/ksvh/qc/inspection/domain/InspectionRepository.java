package vn.ksvh.qc.inspection.domain;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface InspectionRepository extends JpaRepository<Inspection, Long>, JpaSpecificationExecutor<Inspection> {
    boolean existsByCodeIgnoreCase(String code);

    boolean existsByRestaurantIdAndInspectorIdAndStatusNot(Long restaurantId, Long inspectorId, InspectionStatus status);
    List<Inspection> findByInspectorIdAndStatusIn(Long inspectorId, List<InspectionStatus> statuses);

    @Query("""
            select i from Inspection i
            where i.inspectorId = :inspectorId
              and i.submittedAt >= :start and i.submittedAt < :end
              and i.status in :statuses
            """)
    List<Inspection> findMySubmissions(@Param("inspectorId") Long inspectorId, @Param("start") Instant start,
                                       @Param("end") Instant end, @Param("statuses") List<InspectionStatus> statuses);

    List<Inspection> findByStatusIn(List<InspectionStatus> statuses);

    /**
     * Phiếu thuộc kế hoạch có ngày dự kiến đúng {@code day}, cùng quy ước với màn lịch việc (MyScheduleQueryService):
     * ngày kiểm tra của dòng phân công (kế hoạch cũ), trống thì lấy hạn hoàn thành của kế hoạch.
     * Cột thứ hai là ngày kiểm tra của dòng phân công (null = chỉ có hạn hoàn thành).
     */
    @Query("""
            select i, a.scheduledDate from Inspection i, PlanAssignment a, InspectionPlan p
            where a.inspectionId = i.id and p.id = a.planId
              and i.status in :statuses
              and coalesce(a.scheduledDate, p.endDate) = :day
            """)
    List<Object[]> findPlannedOn(@Param("statuses") java.util.Collection<InspectionStatus> statuses,
                                 @Param("day") java.time.LocalDate day);
    @Query("""
            select distinct i from Inspection i, PlanAssignment a, InspectionPlan p
            where a.inspectionId = i.id and p.id = a.planId and i.status in :statuses
              and coalesce(a.scheduledDate, p.endDate) < :day
            order by i.id
            """)
    List<Inspection> findPlannedBefore(Collection<InspectionStatus> statuses, java.time.LocalDate day);

    List<Inspection> findByRestaurantId(Long restaurantId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Inspection i where i.id = :id")
    Optional<Inspection> findForUpdate(@Param("id") Long id);

    @Query("select i.id from Inspection i where i.inspectorId = :inspectorId")
    List<Long> findIdsByInspectorId(@Param("inspectorId") Long inspectorId);

    @Query("""
            select i from Inspection i
            where i.inspectorId = :inspectorId
              and coalesce(i.checkinAt, i.submittedAt, i.createdAt) between :fromInstant and :toInstant
            order by coalesce(i.checkinAt, i.submittedAt, i.createdAt) asc
            """)
    List<Inspection> findByInspectorInRange(@Param("inspectorId") Long inspectorId,
                                            @Param("fromInstant") java.time.Instant fromInstant,
                                            @Param("toInstant") java.time.Instant toInstant);

    @Query("""
            select i from Inspection i
            where i.restaurantId in :restaurantIds
              and (i.inspectionType <> vn.ksvh.qc.inspection.domain.InspectionKind.SURPRISE
                   or (i.status <> vn.ksvh.qc.inspection.domain.InspectionStatus.ASSIGNED
                       and (i.status <> vn.ksvh.qc.inspection.domain.InspectionStatus.CANCELLED or i.checkinAt is not null)))
              and coalesce(i.checkinAt, i.submittedAt, i.createdAt) between :fromInstant and :toInstant
            order by coalesce(i.checkinAt, i.submittedAt, i.createdAt) asc
            """)
    List<Inspection> findByRestaurantsInRange(@Param("restaurantIds") java.util.Collection<Long> restaurantIds,
                                              @Param("fromInstant") java.time.Instant fromInstant,
                                              @Param("toInstant") java.time.Instant toInstant);
}
