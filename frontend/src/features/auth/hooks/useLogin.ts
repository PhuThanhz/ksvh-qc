import { useMutation } from '@tanstack/react-query'
import { authApi } from '@/features/auth/api/auth.api'
import { waitForPendingLogout } from '@/features/auth/hooks/useLogout'
import type { LoginFormValues } from '@/features/auth/schemas/login.schema'
import { applySession } from '@/features/auth/session/session-manager'

export function useLogin() {
  return useMutation({
    mutationFn: (values: LoginFormValues) => waitForPendingLogout().then(() => authApi.login(values)),
    onSuccess: applySession,
  })
}
