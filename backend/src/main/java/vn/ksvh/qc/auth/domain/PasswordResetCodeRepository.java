package vn.ksvh.qc.auth.domain;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;

public interface PasswordResetCodeRepository extends JpaRepository<PasswordResetCode, Long> {

    /** Mã mới nhất của user, khoá dòng để 2 lần xác nhận đồng thời không cùng dùng một mã. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from PasswordResetCode c where c.userId = :userId order by c.createdAt desc, c.id desc limit 1")
    Optional<PasswordResetCode> findLatestForUpdate(@Param("userId") Long userId);

    Optional<PasswordResetCode> findFirstByUserIdOrderByCreatedAtDescIdDesc(Long userId);

    long countByUserIdAndCreatedAtAfter(Long userId, Instant after);

    @Modifying
    @Query("update PasswordResetCode c set c.revokedAt = :now where c.userId = :userId and c.usedAt is null and c.revokedAt is null")
    int revokeOpenForUser(@Param("userId") Long userId, @Param("now") Instant now);
}
