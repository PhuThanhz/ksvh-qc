package vn.ksvh.qc.notification.telegram;

import java.io.IOException;
import java.util.List;

/** Gọi Telegram Bot API. Tách interface để test không gọi mạng thật. */
public interface TelegramClient {

    /** Tin nhắn chữ gửi cho bot trong cuộc trò chuyện riêng (chatId != null), hoặc cập nhật khác bị bỏ qua. */
    record Update(long updateId, Long chatId, String senderName, String text) {}

    /** Mã lỗi theo Bot API (200 = thành công). */
    record SendResult(int status, String description) {}

    /** buttonUrl null → không kèm nút. */
    SendResult sendMessage(long chatId, String html, String buttonUrl) throws IOException, InterruptedException;

    /** Chờ tin mới tối đa 25 giây. */
    List<Update> getUpdates(long offset) throws IOException, InterruptedException;
}
