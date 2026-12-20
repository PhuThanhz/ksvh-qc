package vn.ksvh.qc.notification.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.support.TransactionTemplate;
import vn.ksvh.qc.employee.api.EmployeeContactInfo;
import vn.ksvh.qc.employee.api.EmployeeLookupApi;
import vn.ksvh.qc.notification.domain.*;
import vn.ksvh.qc.notification.dto.NotificationPreferenceRequest;
import vn.ksvh.qc.notification.dto.NotificationPreferenceResponse;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;

import tools.jackson.databind.json.JsonMapper;
import vn.ksvh.qc.notification.push.WebPushService;
import vn.ksvh.qc.notification.telegram.TelegramMessageFormatter;
import vn.ksvh.qc.notification.telegram.TelegramService;

import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationDispatchService {

    private final UserNotificationPreferenceRepository preferenceRepository;
    private final NotificationDispatchRepository dispatchRepository;
    private final List<NotificationChannelSender> senders;
    private final EmailTemplateService emailTemplateService;
    private final UserAccountApi userAccountApi;
    private final EmployeeLookupApi employeeLookupApi;
    private final WebPushService webPushService;
    private final TelegramService telegramService;
    private final TelegramMessageFormatter telegramFormatter;
    private final JsonMapper jsonMapper;
    private final PlatformTransactionManager transactionManager;

    public record DispatchQueued(Long id) {}

    @Async
    @TransactionalEventListener
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void sendQueued(DispatchQueued event) {
        dispatchRepository.lockRetryable(event.id()).ifPresent(this::sendSingle);
    }

    @Async
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void dispatchAsync(Long userId, Long notificationId, String title, String body, String link) {
        dispatchSync(userId, notificationId, title, body, link);
    }

    @Transactional
    public void dispatchSync(Long userId, Long notificationId, String title, String body, String link) {
        if (userId == null) return;

        UserSummary user = userAccountApi.findSummaries(List.of(userId)).get(userId);
        if (user == null || !user.active()) return;
        Optional<EmployeeContactInfo> empContact = employeeLookupApi.findContactByUserId(userId);
        UserNotificationPreference pref = preferenceRepository.findById(userId).orElse(null);

        boolean emailEnabled = pref == null || pref.isEmailEnabled();
        boolean pushEnabled = pref == null || pref.isPushEnabled();

        String resolvedEmail = resolveEmail(pref, empContact, user);

        if (emailEnabled && resolvedEmail != null && !resolvedEmail.isBlank()) {
            String recipientName = empContact.map(EmployeeContactInfo::fullName)
                    .orElseGet(() -> user != null ? user.fullName() : "Đồng nghiệp");
            String htmlContent = emailTemplateService.buildHtmlEmail(recipientName, title, body, link);
            createAndSend(notificationId, userId, "EMAIL", resolvedEmail, title, htmlContent);
        }

        if (pushEnabled) {
            // Mỗi thiết bị một dòng: thử lại thiết bị lỗi không gửi trùng sang thiết bị đã nhận.
            String payload = pushPayload(notificationId, title, body, link);
            for (Long deviceId : webPushService.deviceIds(userId)) {
                createAndSend(notificationId, userId, WebPushNotificationSender.CHANNEL,
                        WebPushNotificationSender.recipientOf(deviceId), title, payload);
            }
        }

        if (!user.hasRole(RoleCodes.EXECUTIVE) && telegramService.canReceive(userId)) {
            createAndSend(notificationId, userId, TelegramNotificationSender.CHANNEL,
                    TelegramNotificationSender.recipientOf(userId), title, telegramFormatter.format(title, body));
        }
    }

    /** Nội dung tin đẩy (JSON, được mã hoá trước khi gửi). Thân tin rút gọn cho vừa màn hình khoá. */
    private String pushPayload(Long notificationId, String title, String body, String link) {
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("title", title);
        data.put("body", body == null ? "" : body.length() > 300 ? body.substring(0, 297) + "…" : body);
        data.put("link", link != null && link.startsWith("/") ? link : "/");
        if (notificationId != null) {
            data.put("notificationId", notificationId);
            data.put("tag", "ksvh-" + notificationId);
        }
        return jsonMapper.writeValueAsString(data);
    }

    private void createAndSend(Long notifId, Long userId, String channel, String recipient, String title, String content) {
        NotificationDispatch dispatch = new NotificationDispatch(notifId, userId, channel, recipient, title, content);
        dispatch = dispatchRepository.save(dispatch);
        sendSingle(dispatch);
    }

    public void sendSingle(NotificationDispatch dispatch) {
        for (NotificationChannelSender sender : senders) {
            if (sender.supports(dispatch.getChannel())) {
                try {
                    sender.send(dispatch);
                    if (!"CANCELLED".equals(dispatch.getStatus())) {
                        dispatch.markSent();
                    }
                } catch (Exception ex) {
                    log.error("Failed to send notification via {}: {}", dispatch.getChannel(), ex.getMessage());
                    dispatch.markFailed(ex.getMessage());
                }
                dispatchRepository.save(dispatch);
                return;
            }
        }
    }

    @Scheduled(cron = "0 */5 * * * *")
    public void retryFailedDispatches() {
        var transaction = new TransactionTemplate(transactionManager);
        for (Long id : dispatchRepository.findRetryableIds()) {
            try {
                transaction.executeWithoutResult(status -> dispatchRepository.lockRetryable(id).ifPresent(this::sendSingle));
            } catch (RuntimeException ex) {
                log.warn("Could not retry notification dispatch #{}", id, ex);
            }
        }
    }

    @Transactional(readOnly = true)
    public NotificationPreferenceResponse getPreferences(CurrentUser currentUser) {
        Long uid = currentUser.id();
        UserNotificationPreference pref = preferenceRepository.findById(uid).orElse(null);
        Optional<EmployeeContactInfo> empContact = employeeLookupApi.findContactByUserId(uid);
        UserSummary user = userAccountApi.findSummaries(List.of(uid)).get(uid);

        String resolvedEmail = resolveEmail(pref, empContact, user);

        return NotificationPreferenceResponse.of(pref, uid, resolvedEmail, webPushService.enabled(), webPushService.deviceIds(uid).size());
    }

    @Transactional
    public NotificationPreferenceResponse updatePreferences(CurrentUser currentUser, NotificationPreferenceRequest req) {
        Long uid = currentUser.id();
        UserNotificationPreference pref = preferenceRepository.findById(uid)
                .orElseGet(() -> new UserNotificationPreference(uid));

        pref.setEmailEnabled(req.emailEnabled());
        pref.setPushEnabled(req.pushEnabled());
        pref.setCustomEmail(req.customEmail() != null && !req.customEmail().isBlank() ? req.customEmail().trim() : null);
        pref = preferenceRepository.save(pref);

        Optional<EmployeeContactInfo> empContact = employeeLookupApi.findContactByUserId(uid);
        UserSummary user = userAccountApi.findSummaries(List.of(uid)).get(uid);
        String resolvedEmail = resolveEmail(pref, empContact, user);

        return NotificationPreferenceResponse.of(pref, uid, resolvedEmail, webPushService.enabled(), webPushService.deviceIds(uid).size());
    }

    /**
     * Email nhận thông báo: email tự nhập trong tuỳ chọn → email tài khoản → email nhân viên → tên đăng nhập nếu là email.
     * Không tự bịa địa chỉ (trước đây gửi tới &lt;username&gt;@ksvh.vn).
     */
    private String resolveEmail(UserNotificationPreference pref, Optional<EmployeeContactInfo> empContact, UserSummary user) {
        if (pref != null && hasText(pref.getCustomEmail())) {
            return pref.getCustomEmail().trim();
        }
        if (user != null && hasText(user.email())) {
            return user.email().trim();
        }
        if (empContact.isPresent() && hasText(empContact.get().email())) {
            return empContact.get().email().trim();
        }
        if (user != null && user.username() != null && user.username().contains("@")) {
            return user.username().trim();
        }
        return null;
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }
}
