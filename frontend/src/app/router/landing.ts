import { ROUTES } from '@/constants/routes'
import { AREA_ACCESS, getHomePath, satisfies, type PermissionHolder } from '@/permissions'
import { safeRedirectPath } from '@/utils/safe-redirect'

/** Liên kết tới đúng một phiếu, lỗi, kế hoạch: từ thông báo và tin Telegram. */
const RECORD_LINK = /\/\d+(?=[/?#]|$)|[?&](finding|plan|inspection|inspectionId)=\d+/

/**
 * Trang mở ra sau khi đăng nhập: luôn là trang chủ của khu vực đang vào (/admin hoặc /qc), không quay lại trang đang xem dở.
 * Riêng liên kết tới một bản ghi cụ thể thì giữ nguyên để bấm thông báo vẫn mở đúng việc.
 */
export function getLandingPath(user: PermissionHolder, requested: string | null): string {
  const path = safeRedirectPath(requested)
  if (path && RECORD_LINK.test(path)) return path
  const wantsQc = path === ROUTES.qc.root || /^\/qc[/?#]/.test(path ?? '')
  return wantsQc && satisfies(user, AREA_ACCESS.qc) ? ROUTES.qc.root : getHomePath(user)
}
