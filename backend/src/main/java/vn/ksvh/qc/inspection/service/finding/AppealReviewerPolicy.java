package vn.ksvh.qc.inspection.service.finding;

import java.util.List;
import vn.ksvh.qc.security.permission.RoleCodes;
import vn.ksvh.qc.user.api.UserSummary;

/**
 * Vai trò KSVH được thẩm định khiếu nại (DOMAIN_SPEC §4 bước 4, bảng quyền §2.1).
 * Đây là các vai trò có quyền {@code finding:review-appeal}; chọn người không có quyền thì khiếu nại sẽ kẹt ở APPEALED.
 */
final class AppealReviewerPolicy {

    static final List<String> KSVH_REVIEWER_ROLES =
            List.of(RoleCodes.KSVH_LEAD, RoleCodes.KSVH_MANAGER, RoleCodes.KSVH_INSPECTOR);

    private AppealReviewerPolicy() {
    }

    static boolean isKsvhReviewer(UserSummary user) {
        return KSVH_REVIEWER_ROLES.stream().anyMatch(user::hasRole);
    }
}
