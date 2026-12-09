package vn.ksvh.qc.notification.dto;

import vn.ksvh.qc.notification.domain.UserNotificationPreference;

/**
 * resolvedEmail: email thực sự nhận thông báo (tự nhập → email tài khoản → email nhân viên).
 * pushAvailable: máy chủ đã cấu hình thông báo đẩy; pushDevices: số thiết bị đã bật.
 */
public record NotificationPreferenceResponse(
        Long userId,
        boolean emailEnabled,
        boolean pushEnabled,
        String customEmail,
        String resolvedEmail,
        boolean pushAvailable,
        int pushDevices
) {
    public static NotificationPreferenceResponse of(UserNotificationPreference pref, Long userId, String resolvedEmail,
                                                    boolean pushAvailable, int pushDevices) {
        if (pref == null) {
            return new NotificationPreferenceResponse(userId, true, true, null, resolvedEmail, pushAvailable, pushDevices);
        }
        return new NotificationPreferenceResponse(userId, pref.isEmailEnabled(), pref.isPushEnabled(),
                pref.getCustomEmail(), resolvedEmail, pushAvailable, pushDevices);
    }
}
