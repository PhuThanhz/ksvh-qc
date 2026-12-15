package vn.ksvh.qc.inspection.service.finding;

import java.util.List;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.user.api.UserSummary;

/**
 * Ai được chọn vào hội đồng thẩm định khiếu nại (DOMAIN_SPEC §4 bước 4, bảng quyền §2.1).
 * Chỉ vai trò KSVH có quyền {@code finding:review-appeal}: Quản lý KSVH và Chuyên viên KSVH.
 * Trưởng nhóm KSVH không thẩm định (chốt với người dùng 15/12/2026, câu hỏi mở Q6) – nếu được chọn,
 * họ không gửi được ý kiến và khiếu nại sẽ kẹt ở APPEALED.
 */
final class AppealReviewerPolicy {

    /** Vai trò KSVH được làm người thẩm định (đại diện KSVH). */
    static final List<String> KSVH_REVIEWER_ROLES = List.of(RoleCodes.KSVH_MANAGER, RoleCodes.KSVH_INSPECTOR);

    private AppealReviewerPolicy() {
    }

    static boolean isKsvhReviewer(UserSummary user) {
        return KSVH_REVIEWER_ROLES.stream().anyMatch(user::hasRole);
    }
}
