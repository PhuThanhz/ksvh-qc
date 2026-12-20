package vn.ksvh.qc.media.api;

import java.time.Instant;

/** Ảnh đại diện: cấp link upload một lần và kiểm tra ảnh trước khi gắn vào tài khoản (CLAUDE.md quy tắc 3). */
public interface AvatarApi {

    /** Link PUT một lần; object key do server sinh. */
    record AvatarUpload(String uploadUrl, String objectKey, Instant expiresAt) {
    }

    /** @throws vn.ksvh.qc.shared.error.BusinessException PAYLOAD_TOO_LARGE nếu ảnh quá lớn */
    AvatarUpload presign(String contentType, long sizeBytes, Long userId);

    /**
     * Key phải do server cấp cho đúng người này và ảnh đã nằm trong kho.
     *
     * @throws vn.ksvh.qc.shared.error.BusinessException AVATAR_INVALID nếu không hợp lệ
     */
    void requireUploaded(String objectKey, Long userId);
}
