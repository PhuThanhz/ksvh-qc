import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/features/auth/api/auth.api'
import type { ChangePasswordFormValues } from '@/features/auth/schemas/change-password.schema'
import { applySession } from '@/features/auth/session/session-manager'

/** Server thu hồi mọi phiên cũ và trả phiên mới cho thiết bị này: áp dụng ngay để không bị đăng xuất. */
export function useChangePassword() {
  return useMutation({
    mutationFn: ({ currentPassword, newPassword }: ChangePasswordFormValues) =>
      authApi.changePassword({ currentPassword, newPassword }),
    onSuccess: applySession,
  })
}
