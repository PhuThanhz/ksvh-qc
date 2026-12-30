package vn.ksvh.qc.user.api;

import java.util.Set;

/** Ảnh chụp tài khoản để xác thực. permissions = hợp các permission của mọi role. avatarKey = object key ảnh đại diện (có thể null). */
public record UserAccount(Long id, String username, String fullName, String email, String passwordHash, boolean active,
                          Set<String> roles, Set<String> permissions, String avatarKey) {
}
