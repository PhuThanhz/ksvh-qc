import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { useNavigate, type RouteObject } from 'react-router'
import { prefetchRoutes } from '@/app/router/prefetch'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { ROUTES } from '@/constants/routes'
import type { MenuEntry } from '@/components/layout/menu.types'
import { useLogout, useSession } from '@/features/auth'
import { unregisterPushDevice, usePushSync } from '@/features/notifications'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'
import { AREA_ACCESS, satisfies } from '@/permissions'

/** Ghép layout quản trị với dữ liệu phiên + đăng xuất (nạp lười riêng cho khu vực /admin). */
export function AdminShell({ menu, routes }: { menu: readonly MenuEntry[]; routes: readonly RouteObject[] }) {
  const { user } = useSession()
  const queryClient = useQueryClient()
  useEffect(() => prefetchRoutes(routes, queryClient, (handle) => satisfies(user, handle?.access)), [routes, queryClient, user])
  const logout = useLogout()
  const confirm = useConfirm()
  const notify = useNotify()
  const navigate = useNavigate()
  usePushSync()

  // Người có quyền chấm/xác nhận (vd. Quản trị) có lối sang giao diện /qc.
  const openQc = satisfies(user, AREA_ACCESS.qc) ? () => void navigate(ROUTES.qc.root) : undefined

  const handleLogout = async () => {
    const ok = await confirm({
      title: 'Đăng xuất khỏi hệ thống?',
      content: 'Bạn sẽ cần đăng nhập lại để tiếp tục làm việc.',
      okText: 'Đăng xuất',
      danger: true,
    })
    if (!ok) return
    await unregisterPushDevice()
    logout.mutate(undefined, {
      onSuccess: () => notify.info('Đã đăng xuất thành công'),
    })
  }

  return <AdminLayout menu={menu} user={user} onLogout={handleLogout} loggingOut={logout.isPending} onOpenQc={openQc} />
}
