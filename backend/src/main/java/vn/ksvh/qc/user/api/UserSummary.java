package vn.ksvh.qc.user.api;

import java.util.Set;

/** Thông tin rút gọn của người dùng cho module khác hiển thị / kiểm tra vai trò. */
/** email: email khai báo trong tài khoản (có thể null). */
public record UserSummary(Long id, String username, String fullName, boolean active, Set<String> roles, String email) {

    public boolean hasRole(String roleCode) {
        return roles.contains(roleCode);
    }
}
