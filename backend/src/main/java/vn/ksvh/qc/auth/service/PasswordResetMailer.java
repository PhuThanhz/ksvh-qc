package vn.ksvh.qc.auth.service;

import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.util.HtmlUtils;

import java.nio.charset.StandardCharsets;

/**
 * Gửi email của module auth (mã đặt lại mật khẩu, mã xác nhận email mới, báo đổi email), bất đồng bộ sau khi lưu thành công
 * (thời gian phản hồi không phụ thuộc việc tài khoản có email hay không).
 * Mail tắt (app.notification.mail.enabled=false hoặc chưa cấu hình spring.mail.host): chỉ ở profile dev mới ghi mã ra log để thử; môi trường khác không bao giờ log mã.
 */
@Slf4j
@Component
class PasswordResetMailer {

    private final ObjectProvider<JavaMailSender> mailSenderProvider;
    private final boolean devProfile;
    /** Dùng chung cấu hình gửi mail với module notification (app.notification.mail.*), đọc trực tiếp để không phụ thuộc module đó. */
    private final boolean mailEnabled;
    private final String fromAddress;
    private final String fromName;

    PasswordResetMailer(ObjectProvider<JavaMailSender> mailSenderProvider, Environment environment,
                        @Value("${app.notification.mail.enabled:false}") boolean mailEnabled,
                        @Value("${app.notification.mail.from-address:noreply@ksvh.vn}") String fromAddress,
                        @Value("${app.notification.mail.from-name:Hệ Thống KSVH QC}") String fromName) {
        this.mailSenderProvider = mailSenderProvider;
        this.devProfile = environment.acceptsProfiles(Profiles.of("dev"));
        this.mailEnabled = mailEnabled;
        this.fromAddress = fromAddress;
        this.fromName = fromName;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void on(PasswordResetService.ResetCodeIssued event) {
        send(event.email(), "[KSVH QC] Mã đặt lại mật khẩu: " + event.code(), body(event),
                "Mã đặt lại mật khẩu", event.code());
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void on(ProfileService.EmailChangeCodeIssued event) {
        String html = """
                <p>Xin chào %s,</p>
                <p>Bạn đang đổi email tài khoản KSVH QC sang địa chỉ này. Mã xác nhận là:</p>
                <p style="font-size:28px;font-weight:700;letter-spacing:6px">%s</p>
                <p>Mã có hiệu lực trong %d phút. Không chia sẻ mã này cho bất kỳ ai.</p>
                <p>Nếu không phải bạn yêu cầu, hãy bỏ qua email này.</p>
                """.formatted(HtmlUtils.htmlEscape(event.fullName()), event.code(), event.ttlMinutes());
        send(event.email(), "[KSVH QC] Mã xác nhận email mới: " + event.code(), html, "Mã xác nhận email mới", event.code());
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    void on(ProfileService.EmailChangedNotice event) {
        String html = """
                <p>Xin chào %s,</p>
                <p>Email nhận mã "Quên mật khẩu" của tài khoản KSVH QC vừa được đổi sang <b>%s</b>.</p>
                <p>Nếu không phải bạn thực hiện, hãy báo ngay cho Quản trị hệ thống và đổi mật khẩu.</p>
                """.formatted(HtmlUtils.htmlEscape(event.fullName()), HtmlUtils.htmlEscape(event.newEmail()));
        send(event.oldEmail(), "[KSVH QC] Email tài khoản đã được thay đổi", html, "Thông báo đổi email", null);
    }

    /** {@code devCode}: mã chỉ được ghi ra log ở profile dev khi chưa cấu hình mail. */
    private void send(String to, String subject, String html, String purpose, String devCode) {
        JavaMailSender mailSender = mailSenderProvider.getIfAvailable();
        if (!mailEnabled || mailSender == null) {
            if (devProfile) {
                log.warn("[DEV - MAIL TẮT] {} gửi tới {}: {}", purpose, to, devCode == null ? subject : devCode);
            } else {
                log.error("Chưa cấu hình gửi email: không gửi được '{}' tới {}", purpose, to);
            }
            return;
        }
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, StandardCharsets.UTF_8.name());
            helper.setFrom(fromAddress, fromName);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(html, true);
            mailSender.send(message);
            log.info("Đã gửi '{}' tới {}", purpose, to);
        } catch (Exception e) {
            log.error("Gửi '{}' tới {} thất bại: {}", purpose, to, e.getMessage());
        }
    }

    private static String body(PasswordResetService.ResetCodeIssued event) {
        return """
                <p>Xin chào %s,</p>
                <p>Mã xác nhận để đặt lại mật khẩu KSVH QC của bạn là:</p>
                <p style="font-size:28px;font-weight:700;letter-spacing:6px">%s</p>
                <p>Mã có hiệu lực trong %d phút. Không chia sẻ mã này cho bất kỳ ai.</p>
                <p>Nếu bạn không yêu cầu đặt lại mật khẩu, hãy bỏ qua email này.</p>
                """.formatted(HtmlUtils.htmlEscape(event.fullName()), event.code(), event.ttlMinutes());
    }
}
