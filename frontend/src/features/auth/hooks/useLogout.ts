import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/features/auth/api/auth.api'
import { endSession } from '@/features/auth/session/session-manager'

/** Mạng chậm: quá thời gian này thì thoát luôn, lời gọi thu hồi vẫn chạy tiếp ở nền. */
const LOGOUT_WAIT_MS = 1200

let pendingRevoke: Promise<void> = Promise.resolve()

/** Chờ lần thu hồi phiên trước xong, để phản hồi đến muộn không xoá nhầm cookie của phiên mới. */
export const waitForPendingLogout = () => pendingRevoke

/** Thu hồi phiên ở server (best effort) rồi kết thúc phiên ở mọi tab, kể cả khi mất mạng. */
export function useLogout() {
  return useMutation({
    mutationFn: () => {
      pendingRevoke = authApi.logout().catch(() => undefined)
      return Promise.race([pendingRevoke, new Promise<void>((resolve) => setTimeout(resolve, LOGOUT_WAIT_MS))])
    },
    onSettled: () => endSession('logout'),
  })
}
