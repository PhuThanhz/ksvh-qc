package vn.ksvh.qc.notification.push;

import java.net.URI;
import java.util.Map;

/** Gửi HTTP tới dịch vụ push của trình duyệt. Tách interface để test không gọi mạng thật. */
public interface PushTransport {

    /** Trả về mã HTTP; ném IOException khi lỗi mạng. */
    int post(URI endpoint, Map<String, String> headers, byte[] body) throws java.io.IOException, InterruptedException;
}
