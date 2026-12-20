import { satisfies, type PermissionHolder } from '@/permissions/permission.service'
import { PERMISSIONS } from '@/permissions/permissions'

/**
 * Người phản hồi lỗi của nhà hàng (Cửa hàng trưởng): có quyền xác nhận / khiếu nại lỗi nhưng không chấm phiếu
 * và không xem toàn hệ thống. Chỉ để chọn cách trình bày /qc, quyền thật do máy chủ kiểm tra.
 */
export function usesStoreView(user: PermissionHolder | null): boolean {
  return satisfies(user, PERMISSIONS.FINDING.RESPOND)
    && !satisfies(user, PERMISSIONS.INSPECTION.PERFORM)
    && !satisfies(user, PERMISSIONS.INSPECTION.READ_ALL)
}
