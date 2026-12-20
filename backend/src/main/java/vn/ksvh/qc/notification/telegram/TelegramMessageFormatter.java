package vn.ksvh.qc.notification.telegram;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.util.HtmlUtils;

import java.net.URI;

/** Dựng tin Telegram: tiêu đề đậm, nội dung rút gọn, nút mở đúng màn hình. */
@Component
public class TelegramMessageFormatter {

    private static final int MAX_BODY = 1000;

    private final String clientUrl;

    TelegramMessageFormatter(@Value("${app.client-url:http://localhost:5273}") String clientUrl) {
        this.clientUrl = clientUrl.replaceFirst("/+$", "");
    }

    public String format(String title, String body) {
        return format(title, body, MAX_BODY);
    }

    String formatGroup(String title, String body) {
        return format(title, body, 3900);
    }

    private String format(String title, String body, int maxBody) {
        String text = body == null ? "" : body.strip();
        if (text.length() > maxBody) {
            int end = maxBody - 1;
            if (Character.isHighSurrogate(text.charAt(end - 1))) end--;
            text = text.substring(0, end) + "…";
        }
        String heading = "<b>" + escape(title) + "</b>";
        return text.isEmpty() ? heading : heading + "\n" + escape(text);
    }

    /** Telegram từ chối cả tin nếu nút trỏ tới tên máy như localhost (địa chỉ IP thì nhận) → khi đó gửi tin không kèm nút. */
    String buttonUrl(String link) {
        if (link == null || !link.startsWith("/") || link.startsWith("//")) {
            return null;
        }
        String host = URI.create(clientUrl).getHost();
        boolean accepted = clientUrl.startsWith("http") && host != null && host.contains(".");
        return accepted ? clientUrl + link : null;
    }

    /** Tên nút nói rõ sẽ mở chức năng nào. */
    static String buttonText(String url) {
        if (url.contains("plan=")) return "Xem kế hoạch";
        if (url.contains("finding=")) return "Xem chi tiết lỗi";
        if (url.contains("/admin/plans")) return "Mở kế hoạch kiểm tra";
        if (url.contains("/admin/findings") || url.contains("tab=findings")) return "Mở danh sách lỗi";
        if (url.contains("tab=schedule")) return "Mở lịch kiểm tra";
        if (url.contains("tab=tasks")) return "Mở phiếu được giao";
        return "Mở KSVH QC";
    }

    static String escape(String input) {
        return input == null ? "" : HtmlUtils.htmlEscape(input, "UTF-8").replace("&#39;", "'");
    }
}
