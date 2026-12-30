package vn.ksvh.qc.notification.telegram;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

/**
 * Bot Telegram do quản trị tạo bằng @BotFather. Thiếu token hoặc tên bot → tắt kênh Telegram.
 * polling: tắt trong test, hoặc khi chạy nhiều bản backend (Telegram chỉ cho một nơi đọc tin của bot).
 */
@ConfigurationProperties(prefix = "app.telegram")
public record TelegramProperties(String botToken, String botUsername, @DefaultValue("true") boolean polling) {

    public TelegramProperties {
        botToken = botToken == null ? "" : botToken.trim();
        botUsername = botUsername == null ? "" : botUsername.trim().replaceFirst("^@", "");
    }

    public boolean configured() {
        return !botToken.isEmpty() && !botUsername.isEmpty();
    }

    /** Không để token lọt vào log. */
    @Override
    public String toString() {
        return "TelegramProperties[configured=" + configured() + ", botUsername=" + botUsername + "]";
    }
}
