package vn.ksvh.qc.notification.push;

import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;

import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * Đăng ký thiết bị và gửi thông báo đẩy (Web Push, VAPID). Miễn phí: trình duyệt dùng dịch vụ push của Google/Apple/Mozilla/Microsoft.
 * Máy chủ chỉ gửi tới endpoint thuộc các dịch vụ này (chống SSRF), nội dung được mã hoá đầu-cuối (RFC 8291).
 */
@Slf4j
@Service
public class WebPushService {

    public static final int MAX_DEVICES_PER_USER = 10;
    /** Tin chưa giao được sau 24 giờ (máy tắt lâu) thì bỏ. */
    private static final int TTL_SECONDS = 24 * 3600;
    private static final Set<String> PUSH_HOSTS = Set.of("fcm.googleapis.com", "updates.push.services.mozilla.com");
    private static final List<String> PUSH_HOST_SUFFIXES = List.of(".push.apple.com", ".notify.windows.com");

    public enum Result { SENT, GONE, FAILED }

    private final PushSubscriptionRepository subscriptions;
    private final PushTransport transport;
    private final Clock clock;
    private final VapidSigner signer;

    public WebPushService(PushSubscriptionRepository subscriptions, PushTransport transport, Clock clock, PushProperties props) {
        this.subscriptions = subscriptions;
        this.transport = transport;
        this.clock = clock;
        VapidSigner s = null;
        if (props.configured()) {
            try {
                s = new VapidSigner(EcKeys.b64(props.publicKey()), EcKeys.b64(props.privateKey()), props.subjectOrDefault());
            } catch (GeneralSecurityException | IllegalArgumentException e) {
                log.error("Khoá VAPID không hợp lệ, tắt thông báo đẩy: {}", e.getMessage());
            }
        } else {
            log.info("Chưa cấu hình khoá VAPID (app.push.vapid.*): thông báo đẩy đang tắt");
        }
        this.signer = s;
    }

    public boolean enabled() {
        return signer != null;
    }

    /** Khoá công khai cho trình duyệt (applicationServerKey); null nếu push tắt. */
    public String publicKey() {
        return signer == null ? null : signer.publicKey();
    }

    @Transactional
    public void subscribe(Long userId, String endpoint, String p256dh, String auth, String userAgent) {
        if (!enabled()) {
            throw new BusinessException(ErrorCode.PUSH_NOT_CONFIGURED, "Máy chủ chưa bật thông báo đẩy");
        }
        URI uri = validateEndpoint(endpoint);
        validateKeys(p256dh, auth);
        Instant now = clock.instant();
        String ua = userAgent == null ? null : userAgent.substring(0, Math.min(255, userAgent.length()));
        subscriptions.findByEndpoint(uri.toString()).ifPresentOrElse(
                s -> s.reassign(userId, p256dh, auth, ua, now),
                () -> subscriptions.save(new PushSubscription(userId, uri.toString(), p256dh, auth, ua, now)));
        subscriptions.flush();
        List<PushSubscription> mine = subscriptions.findByUserIdOrderByCreatedAtAsc(userId);
        if (mine.size() > MAX_DEVICES_PER_USER) {
            subscriptions.deleteAll(mine.subList(0, mine.size() - MAX_DEVICES_PER_USER));
        }
    }

    @Transactional
    public void unsubscribe(Long userId, String endpoint) {
        if (endpoint != null) {
            subscriptions.deleteByUserIdAndEndpoint(userId, endpoint.trim());
        }
    }

    @Transactional(readOnly = true)
    public List<Long> deviceIds(Long userId) {
        if (!enabled()) {
            return List.of();
        }
        return subscriptions.findByUserIdOrderByCreatedAtAsc(userId).stream().map(PushSubscription::getId).toList();
    }

    /**
     * Gửi một tin (JSON) tới một thiết bị. GONE = thiết bị đã huỷ/không còn (đã xoá, không cần thử lại);
     * FAILED = lỗi tạm thời, để job thử lại.
     */
    @Transactional
    public Result send(Long subscriptionId, String payloadJson) {
        if (!enabled()) {
            return Result.FAILED;
        }
        PushSubscription sub = subscriptions.findById(subscriptionId).orElse(null);
        if (sub == null) {
            return Result.GONE;
        }
        try {
            URI endpoint = URI.create(sub.getEndpoint());
            byte[] body = WebPushCrypto.encrypt(payloadJson.getBytes(StandardCharsets.UTF_8),
                    EcKeys.b64(sub.getP256dh()), EcKeys.b64(sub.getAuth()));
            Map<String, String> headers = new LinkedHashMap<>();
            headers.put("Authorization", signer.authorization(endpoint, clock.instant()));
            headers.put("TTL", String.valueOf(TTL_SECONDS));
            headers.put("Urgency", "normal");
            headers.put("Content-Encoding", "aes128gcm");
            headers.put("Content-Type", "application/octet-stream");
            int status = transport.post(endpoint, headers, body);
            if (status >= 200 && status < 300) {
                sub.markSuccess(clock.instant());
                return Result.SENT;
            }
            if (status == 404 || status == 410) {
                log.info("Thiết bị push #{} không còn hiệu lực ({}), xoá đăng ký", sub.getId(), status);
                subscriptions.delete(sub);
                return Result.GONE;
            }
            log.warn("Gửi push tới thiết bị #{} lỗi HTTP {}", sub.getId(), status);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            log.warn("Gửi push tới thiết bị #{} bị ngắt", sub.getId());
        } catch (Exception e) {
            log.warn("Gửi push tới thiết bị #{} lỗi: {}", sub.getId(), e.getMessage());
        }
        sub.markFailure();
        return Result.FAILED;
    }

    /** Chỉ chấp nhận https tới dịch vụ push của trình duyệt (không cho máy chủ gọi URL tuỳ ý). */
    static URI validateEndpoint(String endpoint) {
        URI uri;
        try {
            uri = endpoint == null ? null : URI.create(endpoint.trim());
        } catch (IllegalArgumentException e) {
            uri = null;
        }
        String host = uri == null || uri.getHost() == null ? "" : uri.getHost().toLowerCase(Locale.ROOT);
        boolean knownHost = PUSH_HOSTS.contains(host) || PUSH_HOST_SUFFIXES.stream().anyMatch(host::endsWith);
        if (uri == null || !"https".equals(uri.getScheme()) || uri.getUserInfo() != null
                || (uri.getPort() != -1 && uri.getPort() != 443) || !knownHost || endpoint.length() > 2048) {
            throw new BusinessException(ErrorCode.PUSH_INVALID_SUBSCRIPTION, "Địa chỉ nhận thông báo đẩy không hợp lệ");
        }
        return uri;
    }

    private static void validateKeys(String p256dh, String auth) {
        try {
            EcKeys.publicKey(EcKeys.b64(p256dh));
            if (EcKeys.b64(auth).length != 16) {
                throw new IllegalArgumentException("auth");
            }
        } catch (GeneralSecurityException | IllegalArgumentException | NullPointerException e) {
            throw new BusinessException(ErrorCode.PUSH_INVALID_SUBSCRIPTION, "Khoá thiết bị nhận thông báo đẩy không hợp lệ");
        }
    }
}
