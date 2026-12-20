package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Chạy mỗi ngày lúc 08:00 giờ Việt Nam: báo lỗi quá hạn, nhắc phản hồi biên bản, gửi bản tổng hợp khắc phục
 * và nhắc lỗi đến hạn ngày mai. Mỗi việc chạy độc lập.
 */
@Slf4j
@Component
@RequiredArgsConstructor
class FindingReminderJob {

    private final FindingService findingService;
    private final FindingMorningNotifications morningNotifications;

    @Scheduled(cron = "0 0 8 * * *", zone = "Asia/Ho_Chi_Minh")
    void run() {
        runStep("báo lỗi quá hạn", morningNotifications::sendOverdueNotifications);
        runStep("nhắc phản hồi biên bản", morningNotifications::sendResponseReminders);
        runStep("tổng hợp khắc phục cho nhóm Telegram", morningNotifications::sendRemediationDigest);
        runStep("nhắc sắp đến hạn khắc phục", () -> {
            int count = findingService.sendDueReminders();
            if (count > 0) {
                log.info("Job nhắc sắp đến hạn khắc phục: đã gửi thông báo cho {} lỗi sắp hết hạn vào ngày mai", count);
            }
        });
    }

    /** Một việc lỗi không được làm mất các tin còn lại của buổi sáng. */
    private static void runStep(String name, Runnable step) {
        try {
            step.run();
        } catch (RuntimeException e) {
            log.error("Job 08:00: việc \"{}\" bị lỗi", name, e);
        }
    }
}
