package vn.ksvh.qc.user.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.ksvh.qc.user.api.UserAccount;
import vn.ksvh.qc.user.api.UserAccountApi;
import vn.ksvh.qc.user.api.UserSummary;
import vn.ksvh.qc.user.domain.User;
import vn.ksvh.qc.user.domain.UserRepository;

import java.util.Collection;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
class UserAccountService implements UserAccountApi {

    private final UserRepository userRepository;

    @Override
    public Optional<UserAccount> findByUsername(String username) {
        return userRepository.findByUsername(username).map(UserAccountService::toAccount);
    }

    @Override
    public Optional<UserAccount> findById(Long id) {
        return userRepository.findById(id).map(UserAccountService::toAccount);
    }

    @Override
    public Map<Long, UserSummary> findSummaries(Collection<Long> ids) {
        Set<Long> distinct = ids.stream().filter(Objects::nonNull).collect(Collectors.toSet());
        if (distinct.isEmpty()) {
            return Map.of();
        }
        return userRepository.findWithRolesByIdIn(distinct).stream()
                .collect(Collectors.toUnmodifiableMap(User::getId,
                        u -> new UserSummary(u.getId(), u.getUsername(), u.getFullName(), u.isActive(), u.roleCodes(), u.getEmail(), u.getAvatarKey())));
    }

    @Override
    public java.util.List<UserSummary> findActiveUsersByRoleIn(Collection<String> roleCodes) {
        if (roleCodes == null || roleCodes.isEmpty()) {
            return java.util.List.of();
        }
        return userRepository.findActiveWithRoleIn(roleCodes).stream()
                .map(u -> new UserSummary(u.getId(), u.getUsername(), u.getFullName(), u.isActive(), u.roleCodes(), u.getEmail(), u.getAvatarKey()))
                .toList();
    }

    @Override
    @Transactional
    public void recordLogin(Long userId, java.time.Instant loginAt) {
        if (userId != null) {
            userRepository.findById(userId).ifPresent(u -> u.setLastLoginAt(loginAt));
        }
    }

    @Override
    @Transactional
    public void changeOwnPassword(Long userId, String newPasswordHash) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new vn.ksvh.qc.shared.error.NotFoundException("Không tìm thấy người dùng"));
        user.setPasswordHash(newPasswordHash);
        user.setUpdatedBy(userId);
    }

    @Override
    @Transactional(readOnly = true)
    public boolean emailTaken(String email, Long exceptUserId) {
        return userRepository.existsByEmailIgnoreCaseAndIdNot(email.trim(), exceptUserId);
    }

    @Override
    @Transactional
    public void changeOwnEmail(Long userId, String email) {
        String normalized = email.trim().toLowerCase(java.util.Locale.ROOT);
        if (userRepository.existsByEmailIgnoreCaseAndIdNot(normalized, userId)) {
            throw new vn.ksvh.qc.shared.error.BusinessException(vn.ksvh.qc.shared.error.ErrorCode.USER_EMAIL_TAKEN,
                    "Email '%s' đã được dùng cho tài khoản khác".formatted(normalized));
        }
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new vn.ksvh.qc.shared.error.NotFoundException("Không tìm thấy người dùng"));
        user.setEmail(normalized);
        user.setUpdatedBy(userId);
    }

    @Override
    @Transactional
    public void changeOwnAvatar(Long userId, String avatarKey) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new vn.ksvh.qc.shared.error.NotFoundException("Không tìm thấy người dùng"));
        user.setAvatarKey(avatarKey);
        user.setUpdatedBy(userId);
    }

    @Override
    @Transactional
    public boolean adoptAvatar(Long userId, String avatarKey, Long actorId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new vn.ksvh.qc.shared.error.NotFoundException("Không tìm thấy người dùng"));
        if (user.getAvatarKey() != null) {
            return false;
        }
        user.setAvatarKey(avatarKey);
        user.setUpdatedBy(actorId);
        return true;
    }

    private static UserAccount toAccount(User u) {
        return new UserAccount(u.getId(), u.getUsername(), u.getFullName(), u.getEmail(), u.getPasswordHash(), u.isActive(),
                u.roleCodes(), u.permissionCodes(), u.getAvatarKey());
    }
}
