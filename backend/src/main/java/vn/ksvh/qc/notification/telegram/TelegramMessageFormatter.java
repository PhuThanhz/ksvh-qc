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
        String text = body == null ? "" : body.strip();
        if (text.length() > MAX_BODY) {
            text = text.substring(0, MAX_BODY - 1) + "…";
        }
        String heading = "<b>" + escape(title) + "</b>";
        return text.isEmpty() ? heading : heading + "\n" + escape(text);
    }

    /** Telegram từ chối cả tin nếu nút trỏ tới địa chỉ nội bộ (máy dev) → khi đó gửi tin không kèm nút. */
    String buttonUrl(String link) {
        if (link == null || !link.startsWith("/") || link.startsWith("//")) {
            return null;
        }
        String host = URI.create(clientUrl).getHost();
        boolean isPublic = clientUrl.startsWith("https://") && host != null && host.contains(".") && !host.matches("[0-9.]+");
        return isPublic ? clientUrl + link : null;
    }

    static String escape(String input) {
        return input == null ? "" : HtmlUtils.htmlEscape(input, "UTF-8").replace("&#39;", "'");
    }
}
