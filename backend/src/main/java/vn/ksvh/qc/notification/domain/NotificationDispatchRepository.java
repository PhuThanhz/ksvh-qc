package vn.ksvh.qc.notification.domain;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface NotificationDispatchRepository extends JpaRepository<NotificationDispatch, Long> {

    @Query(value = """
            SELECT id FROM notification_dispatches
            WHERE status IN ('FAILED', 'PENDING') AND retry_count < 3 ORDER BY created_at, id LIMIT 20
            """, nativeQuery = true)
    List<Long> findRetryableIds();

    @Query(value = """
            SELECT * FROM notification_dispatches WHERE id = :id
            AND status IN ('FAILED', 'PENDING') AND retry_count < 3 FOR UPDATE SKIP LOCKED
            """, nativeQuery = true)
    Optional<NotificationDispatch> lockRetryable(Long id);

    Page<NotificationDispatch> findByUserIdOrderByCreatedAtDesc(Long userId, Pageable pageable);

    long countByStatus(String status);
}
