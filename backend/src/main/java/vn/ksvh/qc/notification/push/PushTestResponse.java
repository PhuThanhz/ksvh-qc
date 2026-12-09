package vn.ksvh.qc.notification.push;

/** Kết quả gửi thử: số thiết bị đã gửi được / tổng số thiết bị của người dùng. */
public record PushTestResponse(int sent, int devices) {
}
