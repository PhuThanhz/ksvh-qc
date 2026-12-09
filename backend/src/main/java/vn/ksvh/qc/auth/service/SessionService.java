package vn.ksvh.qc.auth.service;

import lombok.RequiredArgsConstructor;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.auth.domain.RefreshToken;
import vn.ksvh.qc.auth.domain.RefreshTokenRepository;
import vn.ksvh.qc.auth.dto.SessionInfo;
import vn.ksvh.qc.shared.audit.AuditLogEvent;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.error.NotFoundException;
import vn.ksvh.qc.shared.util.TokenHashing;

import java.time.Clock;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Thiết bị đang đăng nhập = các lần đăng nhập (family refresh token) còn dùng được.
 * Đăng xuất thiết bị = thu hồi cả family: thiết bị đó không làm mới phiên được nữa
 * (access token đã cấp vẫn dùng được tới khi hết hạn, tối đa 30 phút).
 */
@Service
@RequiredArgsConstructor
public class SessionService {

    private final RefreshTokenRepository tokens;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    @Transactional(readOnly = true)
    public List<SessionInfo> list(Long userId, String currentRawToken) {
        Instant now = clock.instant();
        UUID current = currentFamily(userId, currentRawToken);
        Map<UUID, List<RefreshToken>> byFamily = tokens.findByUserIdAndFamilyExpiresAtAfter(userId, now).stream()
                .collect(Collectors.groupingBy(RefreshToken::getFamilyId));
        return byFamily.entrySet().stream()
                // Còn hiệu lực khi token mới nhất của family chưa bị thu hồi và chưa hết hạn.
                .filter(e -> e.getValue().stream().anyMatch(t -> t.isUsableAt(now) && t.getRotatedAt() == null))
                .map(e -> toInfo(e.getKey(), e.getValue(), e.getKey().equals(current)))
                .sorted(Comparator.comparing(SessionInfo::current).reversed()
                        .thenComparing(SessionInfo::lastActiveAt, Comparator.reverseOrder()))
                .toList();
    }

    @Transactional
    public void revoke(Long userId, String username, String sessionId, String currentRawToken) {
        UUID family = parse(sessionId);
        if (family.equals(currentFamily(userId, currentRawToken))) {
            throw new BusinessException(ErrorCode.AUTH_SESSION_IS_CURRENT, "Đây là thiết bị bạn đang dùng, hãy chọn Đăng xuất");
        }
        boolean owned = tokens.findByUserIdAndFamilyExpiresAtAfter(userId, clock.instant()).stream()
                .anyMatch(t -> t.getFamilyId().equals(family));
        if (!owned) {
            throw new NotFoundException("Không tìm thấy phiên đăng nhập");
        }
        tokens.revokeFamily(family, clock.instant());
        events.publishEvent(AuditLogEvent.of(userId, "USER_SESSION_REVOKE", "USER", username,
                "Tự đăng xuất một thiết bị khác"));
    }

    /** Đăng xuất mọi thiết bị khác, giữ thiết bị đang dùng. Trả về số lần đăng nhập đã thu hồi. */
    @Transactional
    public int revokeOthers(Long userId, String username, String currentRawToken) {
        Instant now = clock.instant();
        UUID current = currentFamily(userId, currentRawToken);
        long others = list(userId, currentRawToken).stream().filter(s -> !s.current()).count();
        if (current == null) {
            tokens.revokeAllForUser(userId, now);
        } else {
            tokens.revokeAllForUserExcept(userId, current, now);
        }
        events.publishEvent(AuditLogEvent.of(userId, "USER_SESSION_REVOKE_OTHERS", "USER", username,
                "Tự đăng xuất %d thiết bị khác".formatted(others)));
        return (int) others;
    }

    private UUID currentFamily(Long userId, String rawToken) {
        if (rawToken == null || rawToken.isBlank()) {
            return null;
        }
        return tokens.findByTokenHash(TokenHashing.sha256Hex(rawToken))
                .filter(t -> t.getUserId().equals(userId))
                .map(RefreshToken::getFamilyId)
                .orElse(null);
    }

    private static SessionInfo toInfo(UUID family, List<RefreshToken> list, boolean current) {
        RefreshToken first = list.stream().min(Comparator.comparing(RefreshToken::getCreatedAt)).orElseThrow();
        RefreshToken last = list.stream().max(Comparator.comparing(RefreshToken::getCreatedAt)).orElseThrow();
        return new SessionInfo(family.toString(), last.getUserAgent(), last.getIpAddress(),
                first.getCreatedAt(), last.getCreatedAt(), current);
    }

    private static UUID parse(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw new NotFoundException("Không tìm thấy phiên đăng nhập");
        }
    }
}
