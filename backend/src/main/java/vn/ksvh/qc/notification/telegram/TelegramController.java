package vn.ksvh.qc.notification.telegram;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import vn.ksvh.qc.security.CurrentUser;

/** Kết nối Telegram để nhận thông báo. Mọi người dùng đã đăng nhập, chỉ tài khoản của chính mình. */
@RestController
@RequestMapping("/api/v1/notifications/telegram")
@RequiredArgsConstructor
@Tag(name = "Notifications")
public class TelegramController {

    private final TelegramService telegramService;

    @GetMapping
    @Operation(summary = "Trạng thái kết nối Telegram của tôi")
    public TelegramStatusResponse status(@AuthenticationPrincipal Jwt jwt) {
        return telegramService.status(CurrentUser.from(jwt).id());
    }

    @PostMapping("/link")
    @Operation(summary = "Tạo đường dẫn kết nối Telegram (dùng một lần, hết hạn sau 10 phút)")
    public TelegramLinkResponse createLink(@AuthenticationPrincipal Jwt jwt) {
        return telegramService.createLink(CurrentUser.from(jwt).id());
    }

    @DeleteMapping("/link")
    @Operation(summary = "Ngắt kết nối Telegram")
    public ResponseEntity<Void> unlink(@AuthenticationPrincipal Jwt jwt) {
        telegramService.unlink(CurrentUser.from(jwt).id());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/test")
    @Operation(summary = "Gửi tin thử tới Telegram của tôi")
    public ResponseEntity<Void> test(@AuthenticationPrincipal Jwt jwt) {
        telegramService.sendTest(CurrentUser.from(jwt).id());
        return ResponseEntity.noContent().build();
    }
}
