package vn.ksvh.qc.notification.push;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

/** Gửi thử ngay (không qua hàng đợi) để người dùng kiểm tra thiết bị đã nhận được chưa. */
@Service
@RequiredArgsConstructor
class PushTestService {

    private static final String PAYLOAD = """
            {"title":"KSVH QC","body":"Thông báo thử: thiết bị này đã nhận được thông báo đẩy.","link":"/","tag":"ksvh-test"}""";

    private final WebPushService pushService;

    PushTestResponse sendTest(Long userId) {
        List<Long> devices = pushService.deviceIds(userId);
        int sent = 0;
        for (Long id : devices) {
            if (pushService.send(id, PAYLOAD) == WebPushService.Result.SENT) {
                sent++;
            }
        }
        return new PushTestResponse(sent, devices.size());
    }
}
