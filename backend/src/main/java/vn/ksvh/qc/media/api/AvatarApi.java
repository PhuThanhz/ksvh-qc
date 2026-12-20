package vn.ksvh.qc.media.api;

import java.time.Instant;

/** Ảnh đại diện: cấp link upload một lần và kiểm tra ảnh trước khi gắn vào tài khoản (CLAUDE.md quy tắc 3). */
public interface AvatarApi {

    /** Chủ của ảnh; nằm trong object key nên ảnh cấp cho người này không gắn được cho người khác. */
    record Owner(String keyPrefix, Long id) {

        public static Owner user(Long userId) {
            return new Owner("u", userId);
        }

        /** Nhân viên chưa có tài khoản đăng nhập. */
        public static Owner employee(Long employeeId) {
            return new Owner("e", employeeId);
        }

        public String folder() {
            return keyPrefix + id;
        }
    }

    /** Link PUT một lần; object key do server sinh. */
    record AvatarUpload(String uploadUrl, String objectKey, Instant expiresAt) {
    }

    /** @throws vn.ksvh.qc.shared.error.BusinessException PAYLOAD_TOO_LARGE nếu ảnh quá lớn */
    AvatarUpload presign(String contentType, long sizeBytes, Owner owner);

    /**
     * Key phải do server cấp cho đúng người này và ảnh đã nằm trong kho.
     *
     * @throws vn.ksvh.qc.shared.error.BusinessException AVATAR_INVALID nếu không hợp lệ
     */
    void requireUploaded(String objectKey, Owner owner);
}
