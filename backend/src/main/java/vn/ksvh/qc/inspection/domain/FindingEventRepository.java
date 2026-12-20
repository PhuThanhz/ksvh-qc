package vn.ksvh.qc.inspection.domain;

import org.springframework.data.jpa.repository.JpaRepository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;

public interface FindingEventRepository extends JpaRepository<FindingEvent, Long> {
    List<FindingEvent> findByFindingIdOrderByCreatedAtAscIdAsc(Long findingId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select e from FindingEvent e where e.action = 'OVERDUE'
              and e.createdAt >= :start and e.createdAt < :end and e.overdueNotifiedAt is null
            order by e.id
            """)
    List<FindingEvent> findUnnotifiedOverdueEvents(Instant start, Instant end);
}
