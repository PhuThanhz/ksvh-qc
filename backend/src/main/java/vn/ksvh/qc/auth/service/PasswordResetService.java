package vn.ksvh.qc.auth.service;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.auth.domain.PasswordResetCode;
import vn.ksvh.qc.auth.domain.PasswordResetCodeRepository;
import vn.ksvh.qc.auth.dto.ForgotPasswordResponse;
import vn.ksvh.qc.employee.api.EmployeeContactInfo;
import vn.ksvh.qc.employee.api.EmployeeLookupApi;
import vn.ksvh.qc.shared.audit.AuditLogEvent;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.util.TokenHashing;
import vn.ksvh.qc.user.api.UserAccount;
import vn.ksvh.qc.user.api.UserAccountApi;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;

/**
 * Quên mật khẩu: gửi mã 6 số qua email (email tài khoản, hoặc email hồ sơ nhân viên), nhập đúng mã thì đặt mật khẩu mới.
 * <ul>
 *   <li>Phản hồi bước gửi mã luôn giống nhau để không dò được tài khoản nào tồn tại / có email.</li>
 *   <li>Mỗi tài khoản: 1 mã / 60 giây, tối đa 5 mã / giờ (đếm trong DB). Vượt mức thì im lặng không gửi.</li>
 *   <li>Mã sống 10 phút, sai 5 lần thì huỷ; chỉ mã mới nhất còn hiệu lực; DB chỉ lưu SHA-256.</li>
 * </ul>
 */
@Service
public class PasswordResetService {

    public static final Duration CODE_TTL = Duration.ofMinutes(10);
    public static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);
    public static final int MAX_CODES_PER_HOUR = 5;
    public static final int MAX_ATTEMPTS = 5;

    private static final String INVALID = "Mã xác nhận không đúng hoặc đã hết hạn";
    private static final ForgotPasswordResponse RESPONSE =
            new ForgotPasswordResponse((int) RESEND_COOLDOWN.toSeconds(), (int) CODE_TTL.toMinutes());

    private final UserAccountApi users;
    private final EmployeeLookupApi employees;
    private final PasswordResetCodeRepository codes;
    private final PasswordEncoder passwordEncoder;
    private final RefreshTokenService refreshTokens;
    private final LoginAttemptService loginAttempts;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public PasswordResetService(UserAccountApi users, EmployeeLookupApi employees, PasswordResetCodeRepository codes, PasswordEncoder passwordEncoder,
                                RefreshTokenService refreshTokens, LoginAttemptService loginAttempts,
                                ApplicationEventPublisher events, Clock clock) {
        this.users = users;
        this.employees = employees;
        this.codes = codes;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokens = refreshTokens;
        this.loginAttempts = loginAttempts;
        this.events = events;
        this.clock = clock;
    }

    /** Sự kiện gửi mã; mã gốc chỉ nằm trong bộ nhớ, gửi email sau khi transaction commit. */
    public record ResetCodeIssued(String email, String fullName, String code, long ttlMinutes) {
    }

    @Transactional
    public ForgotPasswordResponse requestCode(String username, ClientInfo client) {
        Instant now = clock.instant();
        UserAccount account = users.findByUsername(normalize(username)).filter(UserAccount::active).orElse(null);
        String email = account == null ? null : resetEmail(account);
        if (email == null) {
            return RESPONSE;
        }
        boolean coolingDown = codes.findFirstByUserIdOrderByCreatedAtDescIdDesc(account.id())
                .map(c -> c.getCreatedAt().isAfter(now.minus(RESEND_COOLDOWN)))
                .orElse(false);
        if (coolingDown || codes.countByUserIdAndCreatedAtAfter(account.id(), now.minus(Duration.ofHours(1))) >= MAX_CODES_PER_HOUR) {
            return RESPONSE;
        }

        codes.revokeOpenForUser(account.id(), now);
        String code = "%06d".formatted(random.nextInt(1_000_000));
        String ip = client != null ? client.ipAddress() : null;
        codes.save(new PasswordResetCode(account.id(), hash(account.id(), code), now.plus(CODE_TTL), ip, now));
        events.publishEvent(new ResetCodeIssued(email, account.fullName(), code, CODE_TTL.toMinutes()));
        events.publishEvent(AuditLogEvent.of(account.id(), "USER_PASSWORD_RESET_REQUEST", "USER", account.username(),
                "Yêu cầu mã đặt lại mật khẩu qua email"));
        return RESPONSE;
    }

    /** Sai mã vẫn phải lưu số lần thử, nên không rollback khi ném BusinessException. */
    @Transactional(noRollbackFor = BusinessException.class)
    public void resetPassword(String username, String code, String newPassword) {
        Instant now = clock.instant();
        UserAccount account = users.findByUsername(normalize(username)).filter(UserAccount::active)
                .orElseThrow(PasswordResetService::invalid);
        PasswordResetCode latest = codes.findLatestForUpdate(account.id())
                .filter(c -> c.usable(now))
                .orElseThrow(PasswordResetService::invalid);
        if (!constantTimeEquals(latest.getCodeHash(), hash(account.id(), code))) {
            latest.recordFailure(MAX_ATTEMPTS, now);
            throw invalid();
        }
        latest.markUsed(now);
        users.changeOwnPassword(account.id(), passwordEncoder.encode(newPassword));
        refreshTokens.revokeAllForUser(account.id());
        // Đã chứng minh sở hữu email: gỡ khoá tạm do đăng nhập sai của tài khoản này (mọi IP).
        loginAttempts.clearUser(account.username());
        events.publishEvent(AuditLogEvent.of(account.id(), "USER_PASSWORD_RESET_SELF", "USER", account.username(),
                "Tự đặt lại mật khẩu bằng mã xác nhận qua email"));
    }

    /**
     * Email nhận mã: email tài khoản → email hồ sơ nhân viên → tên đăng nhập nếu là email.
     * Không dùng email tự nhập trong tuỳ chọn thông báo (chưa được xác minh, ai đang đăng nhập cũng đổi được).
     */
    String resetEmail(UserAccount account) {
        if (hasText(account.email())) {
            return account.email().trim();
        }
        String employeeEmail = employees.findContactByUserId(account.id()).map(EmployeeContactInfo::email).orElse(null);
        if (hasText(employeeEmail)) {
            return employeeEmail.trim();
        }
        return account.username() != null && account.username().contains("@") ? account.username().trim() : null;
    }

    private static boolean hasText(String s) {
        return s != null && !s.isBlank();
    }

    private static String normalize(String username) {
        return username == null ? "" : username.trim().toLowerCase(Locale.ROOT);
    }

    /** Gắn userId để cùng một mã của 2 người khác nhau có hash khác nhau. */
    private static String hash(Long userId, String code) {
        return TokenHashing.sha256Hex(userId + ":" + code);
    }

    private static boolean constantTimeEquals(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    private static BusinessException invalid() {
        return new BusinessException(ErrorCode.AUTH_RESET_CODE_INVALID, INVALID);
    }
}
