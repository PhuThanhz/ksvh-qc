package vn.ksvh.qc.inspection.service;

import org.junit.jupiter.api.Test;

import static org.mockito.Mockito.*;

/** Job 08:00: một việc lỗi không được chặn các việc còn lại. */
class FindingReminderJobTests {

    @Test
    void continuesWhenOneStepFails() {
        FindingService findings = mock(FindingService.class);
        FindingMorningNotifications morning = mock(FindingMorningNotifications.class);
        doThrow(new IllegalStateException("lỗi thử")).when(morning).sendOverdueNotifications();

        new FindingReminderJob(findings, morning).run();

        verify(morning).sendResponseReminders();
        verify(morning).sendRemediationDigest();
        verify(findings).sendDueReminders();
    }
}
