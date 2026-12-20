package vn.ksvh.qc.user.api;

import java.util.Collection;
import java.util.Map;
import java.util.Optional;

/** Tra cứu tài khoản cho module auth. Không lộ entity ra ngoài module user. */
public interface UserAccountApi {

    Optional<UserAccount> findByUsername(String username);

    Optional<UserAccount> findById(Long id);

    /** Tra nhiều người dùng một lần (tránh N+1). Id không tồn tại thì không có trong kết quả. */
    Map<Long, UserSummary> findSummaries(Collection<Long> ids);

    /** Tìm các người dùng active có ít nhất một trong các vai trò được truyền vào. */
    java.util.List<UserSummary> findActiveUsersByRoleIn(Collection<String> roleCodes);

    /** Cập nhật thời điểm đăng nhập / hoạt động mới nhất của người dùng. */
    void recordLogin(Long userId, java.time.Instant loginAt);

    /** Người dùng tự đổi mật khẩu (hash đã mã hoá). Module auth chịu trách nhiệm kiểm tra mật khẩu cũ và thu hồi phiên. */
    void changeOwnPassword(Long userId, String newPasswordHash);

    /** Email (không phân biệt hoa thường) đã thuộc tài khoản khác ngoài {@code exceptUserId} chưa. */
    boolean emailTaken(String email, Long exceptUserId);

    /** Người dùng tự đổi email sau khi module auth đã xác minh mã gửi tới email mới. Trùng tài khoản khác → USER_EMAIL_TAKEN. */
    void changeOwnEmail(Long userId, String email);

    /** Người dùng tự đổi ảnh đại diện. Module auth đã xác minh ảnh; {@code null} = gỡ ảnh. */
    void changeOwnAvatar(Long userId, String avatarKey);

    /** Nhận ảnh từ hồ sơ nhân viên vừa liên kết. @return false nếu tài khoản đã có ảnh riêng (giữ nguyên ảnh đó) */
    boolean adoptAvatar(Long userId, String avatarKey, Long actorId);
}
