package vn.ksvh.qc.notification.push;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import vn.ksvh.qc.security.CurrentUser;

/** Bật/tắt thông báo đẩy cho thiết bị đang dùng. Mọi người dùng đã đăng nhập, chỉ thiết bị của chính mình. */
@RestController
@RequestMapping("/api/v1/notifications/push")
@RequiredArgsConstructor
@Tag(name = "Notifications")
public class PushController {

    private final WebPushService pushService;
    private final PushTestService testService;

    @GetMapping("/public-key")
    @Operation(summary = "Khoá công khai VAPID để trình duyệt đăng ký nhận thông báo đẩy")
    public PushConfigResponse publicKey() {
        return new PushConfigResponse(pushService.enabled(), pushService.publicKey());
    }

    @PostMapping("/subscriptions")
    @Operation(summary = "Đăng ký thiết bị hiện tại nhận thông báo đẩy")
    public ResponseEntity<Void> subscribe(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PushSubscriptionRequest req,
                                          HttpServletRequest request) {
        pushService.subscribe(CurrentUser.from(jwt).id(), req.endpoint(), req.keys().p256dh(), req.keys().auth(),
                request.getHeader(HttpHeaders.USER_AGENT));
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/subscriptions")
    @Operation(summary = "Huỷ nhận thông báo đẩy trên thiết bị hiện tại")
    public ResponseEntity<Void> unsubscribe(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PushUnsubscribeRequest req) {
        pushService.unsubscribe(CurrentUser.from(jwt).id(), req.endpoint());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/test")
    @Operation(summary = "Gửi thông báo thử tới các thiết bị của tôi")
    public PushTestResponse test(@AuthenticationPrincipal Jwt jwt) {
        return testService.sendTest(CurrentUser.from(jwt).id());
    }
}
