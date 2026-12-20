package vn.ksvh.qc.notification.telegram;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.SmartLifecycle;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Đọc tin người dùng nhắn cho bot (long polling) để nhận mã kết nối và lệnh /stop.
 * Dùng polling thay webhook để không cần mở thêm địa chỉ công khai; chạy luồng riêng, không chiếm luồng của các job.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class TelegramUpdatePoller implements SmartLifecycle {

    private static final long RETRY_MS = 10_000;

    private final TelegramProperties properties;
    private final TelegramClient client;
    private final TelegramService service;
    private final TelegramGroupService groups;

    private volatile boolean running;
    private Thread worker;

    @Override
    public void start() {
        if (properties.configured() && properties.polling()) {
            running = true;
            worker = Thread.ofVirtual().name("telegram-poller").start(this::run);
            log.info("Bot Telegram @{} đã sẵn sàng", properties.botUsername());
        }
    }

    @Override
    public void stop() {
        running = false;
        if (worker != null) {
            worker.interrupt();
        }
    }

    @Override
    public boolean isRunning() {
        return running;
    }

    private void run() {
        long offset = 0;
        while (running) {
            try {
                for (TelegramClient.Update update : client.getUpdates(offset)) {
                    offset = update.updateId() + 1;
                    process(update);
                }
            } catch (InterruptedException e) {
                return;
            } catch (Exception e) {
                log.warn("Không đọc được tin từ Telegram, thử lại sau 10 giây: {}", describe(e));
                try {
                    Thread.sleep(RETRY_MS);
                } catch (InterruptedException ie) {
                    return;
                }
            }
        }
    }

    /** Một tin lỗi không được làm dừng việc đọc các tin sau. */
    void process(TelegramClient.Update update) throws InterruptedException {
        try {
            String reply = update.isGroup() ? groups.handle(update) : service.handle(update);
            if (reply != null) {
                client.sendMessage(update.chatId(), reply, null);
            }
        } catch (InterruptedException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Xử lý tin Telegram #{} lỗi: {}", update.updateId(), describe(e));
        }
    }

    private static String describe(Exception e) {
        return e.getClass().getSimpleName() + (e.getMessage() == null ? "" : ": " + e.getMessage());
    }
}
