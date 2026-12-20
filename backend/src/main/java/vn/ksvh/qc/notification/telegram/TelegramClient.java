package vn.ksvh.qc.notification.telegram;

import java.io.IOException;
import java.util.List;

/** Gọi Telegram Bot API. Tách interface để test không gọi mạng thật. */
public interface TelegramClient {

    record Update(long updateId, Long chatId, String senderName, String text, String chatType, String chatTitle,
                  Long migrateToChatId, Long migrateFromChatId) {

        public Update(long updateId, Long chatId, String senderName, String text) {
            this(updateId, chatId, senderName, text, "private", null, null, null);
        }

        public boolean isPrivate() {
            return "private".equals(chatType);
        }

        public boolean isGroup() {
            return "group".equals(chatType) || "supergroup".equals(chatType);
        }
    }

    /** Mã lỗi theo Bot API (200 = thành công). */
    record SendResult(int status, String description, Long migrateToChatId) {
        public SendResult(int status, String description) {
            this(status, description, null);
        }
    }

    /** buttonUrl null → không kèm nút. */
    SendResult sendMessage(long chatId, String html, String buttonUrl) throws IOException, InterruptedException;

    /** Chờ tin mới tối đa 25 giây. */
    List<Update> getUpdates(long offset) throws IOException, InterruptedException;
}
