package vn.ksvh.qc.auth.service;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.auth.domain.EmailChangeCode;
import vn.ksvh.qc.auth.domain.EmailChangeCodeRepository;
import vn.ksvh.qc.auth.dto.EmailChangeResponse;
import vn.ksvh.qc.auth.dto.ProfileResponse;
import vn.ksvh.qc.employee.api.EmployeeSelfServiceApi;
import vn.ksvh.qc.media.api.AvatarApi;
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
 * Hồ sơ cá nhân: xem thông tin, tự đổi email (mật khẩu + mã gửi tới email mới), tự sửa số điện thoại.
 * Email mới chỉ được lưu khi nhập đúng mã → chắc chắn người dùng sở hữu địa chỉ đó (dùng cho "Quên mật khẩu").
 */
@Service
public class ProfileService {

    public static final Duration CODE_TTL = Duration.ofMinutes(10);
    public static final Duration RESEND_COOLDOWN = Duration.ofSeconds(60);
    public static final int MAX_CODES_PER_HOUR = 5;
    public static final int MAX_ATTEMPTS = 5;

    private final UserAccountApi users;
    private final EmployeeSelfServiceApi employees;
    private final PasswordResetService passwordReset;
    private final EmailChangeCodeRepository codes;
    private final PasswordEncoder passwordEncoder;
    private final LoginAttemptService loginAttempts;
    private final AvatarApi avatars;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final SecureRandom random = new SecureRandom();

    public ProfileService(UserAccountApi users, EmployeeSelfServiceApi employees, PasswordResetService passwordReset,
                          EmailChangeCodeRepository codes, PasswordEncoder passwordEncoder, LoginAttemptService loginAttempts,
                          AvatarApi avatars, ApplicationEventPublisher events, Clock clock) {
        this.users = users;
        this.employees = employees;
        this.passwordReset = passwordReset;
        this.codes = codes;
        this.passwordEncoder = passwordEncoder;
        this.loginAttempts = loginAttempts;
        this.avatars = avatars;
        this.events = events;
        this.clock = clock;
    }

    /** Mã gửi tới email mới; mã gốc chỉ nằm trong bộ nhớ, gửi sau khi transaction commit. */
    public record EmailChangeCodeIssued(String email, String fullName, String code, long ttlMinutes) {
    }

    /** Báo cho email cũ biết email tài khoản vừa bị đổi (phát hiện bị chiếm tài khoản). */
    public record EmailChangedNotice(String oldEmail, String fullName, String newEmail) {
    }

    @Transactional(readOnly = true)
    public ProfileResponse profile(Long userId) {
        UserAccount account = activeAccount(userId);
        var employee = employees.findProfileByUserId(userId).orElse(null);
        return new ProfileResponse(account.id(), account.username(), account.fullName(), account.email(),
                passwordReset.resetEmail(account), account.roles().stream().sorted().toList(),
                ProfileResponse.EmployeeInfo.from(employee), account.avatarKey());
    }

    @Transactional
    public EmailChangeResponse requestEmailChange(Long userId, String newEmail, String currentPassword, ClientInfo client) {
        Instant now = clock.instant();
        UserAccount account = activeAccount(userId);
        verifyPassword(account, currentPassword, client);

        String email = newEmail.trim().toLowerCase(Locale.ROOT);
        if (email.equalsIgnoreCase(account.email() == null ? "" : account.email())) {
            throw new BusinessException(ErrorCode.ACCOUNT_EMAIL_UNCHANGED, "Email mới trùng email hiện tại");
        }
        if (users.emailTaken(email, userId)) {
            throw new BusinessException(ErrorCode.USER_EMAIL_TAKEN, "Email '%s' đã được dùng cho tài khoản khác".formatted(email));
        }
        long waitSeconds = codes.findFirstByUserIdOrderByCreatedAtDescIdDesc(userId)
                .map(c -> Duration.between(now, c.getCreatedAt().plus(RESEND_COOLDOWN)).toSeconds())
                .orElse(0L);
        if (waitSeconds > 0) {
            throw new BusinessException(ErrorCode.ACCOUNT_CODE_COOLDOWN, "Vui lòng chờ %d giây rồi gửi lại mã".formatted(waitSeconds));
        }
        if (codes.countByUserIdAndCreatedAtAfter(userId, now.minus(Duration.ofHours(1))) >= MAX_CODES_PER_HOUR) {
            throw new BusinessException(ErrorCode.ACCOUNT_CODE_COOLDOWN, "Bạn đã yêu cầu quá nhiều mã, vui lòng thử lại sau 1 giờ");
        }

        codes.revokeOpenForUser(userId, now);
        String code = "%06d".formatted(random.nextInt(1_000_000));
        codes.save(new EmailChangeCode(userId, email, hash(userId, code), now.plus(CODE_TTL), now));
        events.publishEvent(new EmailChangeCodeIssued(email, account.fullName(), code, CODE_TTL.toMinutes()));
        return new EmailChangeResponse(email, (int) RESEND_COOLDOWN.toSeconds(), (int) CODE_TTL.toMinutes());
    }

    /** Sai mã vẫn phải lưu số lần thử, nên không rollback khi ném BusinessException. */
    @Transactional(noRollbackFor = BusinessException.class)
    public ProfileResponse confirmEmailChange(Long userId, String code) {
        Instant now = clock.instant();
        UserAccount account = activeAccount(userId);
        EmailChangeCode latest = codes.findLatestForUpdate(userId).filter(c -> c.usable(now))
                .orElseThrow(ProfileService::invalidCode);
        if (!MessageDigest.isEqual(latest.getCodeHash().getBytes(StandardCharsets.UTF_8),
                hash(userId, code).getBytes(StandardCharsets.UTF_8))) {
            latest.recordFailure(MAX_ATTEMPTS, now);
            throw invalidCode();
        }
        latest.markUsed(now);
        users.changeOwnEmail(userId, latest.getNewEmail());
        if (account.email() != null && !account.email().isBlank()) {
            events.publishEvent(new EmailChangedNotice(account.email(), account.fullName(), latest.getNewEmail()));
        }
        events.publishEvent(AuditLogEvent.of(userId, "USER_EMAIL_CHANGE_SELF", "USER", account.username(),
                "Tự đổi email: %s → %s".formatted(account.email() == null ? "(trống)" : account.email(), latest.getNewEmail())));
        return profile(userId);
    }

    @Transactional
    public ProfileResponse updatePhone(Long userId, String phone) {
        activeAccount(userId);
        employees.updateOwnPhone(userId, phone);
        return profile(userId);
    }

    public AvatarApi.AvatarUpload presignAvatar(Long userId, String contentType, long sizeBytes) {
        activeAccount(userId);
        return avatars.presign(contentType, sizeBytes, AvatarApi.Owner.user(userId));
    }

    @Transactional
    public ProfileResponse updateAvatar(Long userId, String objectKey) {
        UserAccount account = activeAccount(userId);
        avatars.requireUploaded(objectKey, AvatarApi.Owner.user(userId));
        users.changeOwnAvatar(userId, objectKey);
        events.publishEvent(AuditLogEvent.of(userId, "USER_AVATAR_CHANGE_SELF", "USER", account.username(), "Tự đổi ảnh đại diện"));
        return profile(userId);
    }

    @Transactional
    public ProfileResponse removeAvatar(Long userId) {
        UserAccount account = activeAccount(userId);
        if (account.avatarKey() != null) {
            users.changeOwnAvatar(userId, null);
            events.publishEvent(AuditLogEvent.of(userId, "USER_AVATAR_CHANGE_SELF", "USER", account.username(), "Tự gỡ ảnh đại diện"));
        }
        return profile(userId);
    }

    private void verifyPassword(UserAccount account, String password, ClientInfo client) {
        String ip = client != null ? client.ipAddress() : null;
        loginAttempts.checkAllowed(account.username(), ip);
        if (!passwordEncoder.matches(password, account.passwordHash())) {
            loginAttempts.recordFailure(account.username(), ip);
            throw new BusinessException(ErrorCode.AUTH_WRONG_PASSWORD, "Mật khẩu hiện tại không đúng");
        }
        loginAttempts.recordSuccess(account.username(), ip);
    }

    private UserAccount activeAccount(Long userId) {
        return users.findById(userId).filter(UserAccount::active)
                .orElseThrow(() -> new BusinessException(ErrorCode.AUTH_SESSION_EXPIRED, "Tài khoản không còn hoạt động"));
    }

    private static String hash(Long userId, String code) {
        return TokenHashing.sha256Hex("email:" + userId + ":" + code);
    }

    private static BusinessException invalidCode() {
        return new BusinessException(ErrorCode.ACCOUNT_EMAIL_CODE_INVALID, "Mã xác nhận không đúng hoặc đã hết hạn");
    }
}
