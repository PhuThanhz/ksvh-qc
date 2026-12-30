package vn.ksvh.qc.inspection.service;

import lombok.RequiredArgsConstructor;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Component;
import vn.ksvh.qc.inspection.domain.Finding;
import vn.ksvh.qc.inspection.domain.FindingStatus;
import vn.ksvh.qc.inspection.domain.Inspection;
import vn.ksvh.qc.inspection.domain.InspectionKind;
import vn.ksvh.qc.inspection.domain.InspectionRepository;
import vn.ksvh.qc.inspection.domain.InspectionStatus;
import vn.ksvh.qc.organization.api.OrgUnitLookupApi;
import vn.ksvh.qc.organization.api.OrgUnitRef;
import vn.ksvh.qc.security.CurrentUser;
import vn.ksvh.qc.security.permission.PermissionCodes;
import vn.ksvh.qc.shared.error.BusinessException;
import vn.ksvh.qc.shared.error.ErrorCode;
import vn.ksvh.qc.shared.error.NotFoundException;

import java.util.EnumSet;
import java.util.List;
import java.util.Objects;
import java.util.Set;

/**
 * Kiểm tra quyền truy cập phiếu chấm và lỗi vi phạm:
 * {@code inspection:read:all} xem mọi thứ; còn lại chỉ thấy phiếu được giao
 * hoặc phiếu của nhà hàng mình là CHT / OBM (trừ phiếu đột xuất chưa bắt đầu chấm).
 */
@Component
@RequiredArgsConstructor
public class InspectionAccess {

    private static final String DENIED = "Bạn không có quyền với dữ liệu này";

    /** Lỗi chưa xử lý xong (chưa đóng, chưa bỏ). */
    public static final Set<FindingStatus> OPEN_FINDING_STATUSES =
            EnumSet.complementOf(EnumSet.of(FindingStatus.CLOSED, FindingStatus.DISMISSED));

    private final OrgUnitLookupApi orgUnitLookupApi;
    private final InspectionRepository inspectionRepository;

    public boolean canReadAll(CurrentUser user) {
        return user.has(PermissionCodes.INSPECTION_READ_ALL);
    }

    static void requireCreate(CurrentUser user) {
        if (!user.has(PermissionCodes.PLAN_CREATE)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không có quyền tạo phiếu kiểm tra");
        }
    }

    /** Điều kiện lọc danh sách phiếu theo phạm vi người dùng; {@code null} = không giới hạn. */
    public Specification<Inspection> inspectionScope(CurrentUser user) {
        if (canReadAll(user)) {
            return null;
        }
        List<Long> restaurants = orgUnitLookupApi.findRestaurantIdsManagedBy(user.id());
        return (root, q, cb) -> restaurants.isEmpty()
                ? cb.equal(root.get("inspectorId"), user.id())
                : cb.or(cb.equal(root.get("inspectorId"), user.id()),
                        cb.and(root.get("restaurantId").in(restaurants), cb.not(cb.and(
                                cb.equal(root.get("inspectionType"), InspectionKind.SURPRISE),
                                cb.or(cb.equal(root.get("status"), InspectionStatus.ASSIGNED),
                                        cb.and(cb.equal(root.get("status"), InspectionStatus.CANCELLED),
                                                cb.isNull(root.get("checkinAt"))))))));
    }

    /**
     * Phiếu đột xuất Chuyên viên chưa bắt đầu chấm (kể cả bị huỷ trước khi chấm, vì thường có phiếu thay thế):
     * CHT / OBM của nhà hàng không được biết trước. Cùng điều kiện với {@link #inspectionScope} và lịch công tác.
     */
    static boolean isUndisclosedSurprise(Inspection i) {
        return i.getInspectionType() == InspectionKind.SURPRISE
                && (i.getStatus() == InspectionStatus.ASSIGNED
                || (i.getStatus() == InspectionStatus.CANCELLED && i.getCheckinAt() == null));
    }

    /** Điều kiện lọc danh sách lỗi; lỗi thuộc phiếu được giao được xử lý bằng danh sách id phiếu. */
    public Specification<Finding> findingScope(CurrentUser user, List<Long> ownInspectionIds) {
        if (canReadAll(user)) {
            return null;
        }
        List<Long> restaurants = orgUnitLookupApi.findRestaurantIdsManagedBy(user.id());
        return (root, q, cb) -> {
            var byRestaurant = restaurants.isEmpty() ? cb.disjunction() : root.get("restaurantId").in(restaurants);
            var byInspection = ownInspectionIds.isEmpty() ? cb.disjunction() : root.get("inspectionId").in(ownInspectionIds);
            return cb.or(byRestaurant, byInspection);
        };
    }

    public void requireRead(Inspection inspection, CurrentUser user) {
        if (canReadAll(user) || isInspector(inspection, user)) {
            return;
        }
        if (managesRestaurant(inspection.getRestaurantId(), user)) {
            if (isUndisclosedSurprise(inspection)) {
                // Trả "không tìm thấy" để không lộ là phiếu có tồn tại.
                throw new NotFoundException("Không tìm thấy phiếu kiểm tra");
            }
            return;
        }
        throw new BusinessException(ErrorCode.ACCESS_DENIED, DENIED);
    }

    /**
     * Xem chi tiết một lỗi: như quyền xem phiếu, thêm Chuyên viên có phiếu (chưa huỷ) tại nhà hàng đó được xem
     * lỗi còn tồn đọng do người khác ghi nhận. Chỉ để xem; nghiệm thu vẫn theo {@link #requireVerifier}.
     */
    public void requireFindingRead(Finding finding, Inspection inspection, CurrentUser user) {
        if (OPEN_FINDING_STATUSES.contains(finding.getStatus()) && hasInspectionAt(finding.getRestaurantId(), user)) {
            return;
        }
        requireRead(inspection, user);
    }

    /**
     * Hồ sơ rủi ro của nhà hàng: người xem toàn hệ thống / báo cáo, CHT và OBM phụ trách,
     * hoặc Chuyên viên có phiếu (chưa huỷ) được giao tại nhà hàng đó.
     */
    public void requireRestaurantRead(Long restaurantId, CurrentUser user) {
        if (canReadAll(user) || user.has(PermissionCodes.REPORT_READ) || managesRestaurant(restaurantId, user)
                || hasInspectionAt(restaurantId, user)) {
            return;
        }
        throw new BusinessException(ErrorCode.ACCESS_DENIED, DENIED);
    }

    /** Chỉ Chuyên viên được giao mới check-in / chấm phiếu. */
    public void requireAssignedInspector(Inspection inspection, CurrentUser user) {
        if (!isInspector(inspection, user)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Phiếu này không được giao cho bạn");
        }
    }

    /** Chỉ CHT của nhà hàng mới xác nhận / khiếu nại / khắc phục lỗi. */
    public void requireStoreManager(Long restaurantId, CurrentUser user) {
        OrgUnitRef rest = orgUnitLookupApi.findRefs(List.of(restaurantId)).get(restaurantId);
        if (rest == null || !Objects.equals(rest.storeManagerUserId(), user.id())) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải Cửa hàng trưởng của nhà hàng này");
        }
    }

    /** Nghiệm thu: Chuyên viên chấm phiếu đó, hoặc người được xem mọi phiếu. */
    public void requireVerifier(Inspection inspection, CurrentUser user) {
        if (!canReadAll(user) && !isInspector(inspection, user)) {
            throw new BusinessException(ErrorCode.ACCESS_DENIED, "Bạn không phải Chuyên viên phụ trách phiếu này");
        }
    }

    private boolean hasInspectionAt(Long restaurantId, CurrentUser user) {
        return inspectionRepository.existsByRestaurantIdAndInspectorIdAndStatusNot(restaurantId, user.id(), InspectionStatus.CANCELLED);
    }

    private boolean isInspector(Inspection inspection, CurrentUser user) {
        return Objects.equals(inspection.getInspectorId(), user.id());
    }

    private boolean managesRestaurant(Long restaurantId, CurrentUser user) {
        return orgUnitLookupApi.findRestaurantIdsManagedBy(user.id()).contains(restaurantId);
    }
}
