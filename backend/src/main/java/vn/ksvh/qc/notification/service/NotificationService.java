package vn.ksvh.qc.notification.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import vn.ksvh.qc.notification.domain.Notification;
import vn.ksvh.qc.notification.domain.NotificationRepository;
import vn.ksvh.qc.notification.domain.NotificationType;
import vn.ksvh.qc.notification.dto.NotificationResponse;
import vn.ksvh.qc.notification.dto.UnreadCountResponse;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.web.PageResponse;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository repository;
    private final NotificationDispatchService dispatchService;
    private final NotificationSseService sseService;

    @Transactional
    public Notification create(Long userId, NotificationType type, String title, String body, String link) {
        if (userId == null) {
            return null;
        }
        // Chỉ gộp vào thông báo chưa đọc trong 1 giờ qua khi CÙNG loại, CÙNG tiêu đề và CÙNG đường dẫn (bấm vào ra đúng
        // một chỗ, vd nhiều phiếu được giao liên tiếp). Hai kế hoạch hay hai lỗi khác nhau là hai việc riêng: gộp lại thì
        // số trên chuông không tăng và chỉ mở được việc cuối cùng.
        Instant oneHourAgo = Instant.now().minus(java.time.Duration.ofHours(1));
        var existing = repository.findFirstByUserIdAndTypeAndTitleAndLinkAndReadAtIsNullAndCreatedAtAfterOrderByCreatedAtDesc(
                userId, type, title, link, oneHourAgo);
        if (existing.isPresent()) {
            Notification n = existing.get();
            // Tin mới nhất đứng trước và thông báo nổi lên đầu danh sách
            n.setBody(body + "\n• " + n.getBody());
            n.setCreatedAt(Instant.now());
            n = repository.save(n);
            // Mỗi sự kiện mới vẫn gửi push/email/SSE riêng, kể cả khi trong app đã gộp.
            dispatchAfterCommit(userId, NotificationResponse.from(n), title, body, link);
            return n;
        }
        Notification n = new Notification(userId, type, title, body, link);
        n = repository.save(n);
        dispatchAfterCommit(userId, NotificationResponse.from(n), title, body, link);
        return n;
    }

    @Transactional
    public void createBatch(Collection<Long> userIds, NotificationType type, String title, String body, String link) {
        if (userIds == null || userIds.isEmpty()) {
            return;
        }
        for (Long uid : userIds) {
            if (uid != null) {
                create(uid, type, title, body, link);
            }
        }
    }

    private void dispatchAfterCommit(Long userId, NotificationResponse response, String title, String body, String link) {
        Runnable trigger = () -> {
            sseService.push(userId, response);
            dispatchService.dispatchAsync(userId, response.id(), title, body, link);
        };
        if (TransactionSynchronizationManager.isActualTransactionActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    trigger.run();
                }
            });
        } else {
            trigger.run();
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getMyNotifications(CurrentUser user, Pageable pageable) {
        Page<Notification> page = repository.findByUserIdOrderByCreatedAtDesc(user.id(), pageable);
        return PageResponse.of(page, NotificationResponse::from);
    }

    @Transactional(readOnly = true)
    public UnreadCountResponse getUnreadCount(CurrentUser user) {
        long count = repository.countByUserIdAndReadAtIsNull(user.id());
        return new UnreadCountResponse(count);
    }

    @Transactional
    public NotificationResponse markAsRead(Long id, CurrentUser user) {
        Notification n = repository.findByIdAndUserId(id, user.id())
                .orElseThrow(() -> new BusinessException(ErrorCode.NOT_FOUND, "Không tìm thấy thông báo"));
        if (n.getReadAt() == null) {
            n.setReadAt(Instant.now());
            n = repository.save(n);
        }
        return NotificationResponse.from(n);
    }

    @Transactional
    public void markAllAsRead(CurrentUser user) {
        repository.markAllAsRead(user.id(), Instant.now());
    }
}
