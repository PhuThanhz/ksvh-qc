package vn.ksvh.qc.notification.telegram;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

interface TelegramGroupRepository extends JpaRepository<TelegramGroup, TelegramGroupPurpose> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from TelegramGroup g order by g.purpose")
    List<TelegramGroup> lockAll();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select g from TelegramGroup g where g.purpose = :purpose")
    Optional<TelegramGroup> lockByPurpose(TelegramGroupPurpose purpose);

    Optional<TelegramGroup> findByChatId(Long chatId);

    boolean existsByChatId(Long chatId);
}
