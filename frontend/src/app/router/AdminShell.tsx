import { useEffect } from 'react'
import type { RouteObject } from 'react-router'
import { prefetchRouteChunks } from '@/app/router/prefetch'
import { AdminLayout } from '@/components/layout/AdminLayout'
import type { MenuEntry } from '@/components/layout/menu.types'
import { useLogout, useSession } from '@/features/auth'
import { unregisterPushDevice, usePushSync } from '@/features/notifications'
import { useConfirm } from '@/hooks/useConfirm'
import { useNotify } from '@/hooks/useNotify'

/** Ghép layout quản trị với dữ liệu phiên + đăng xuất (nạp lười riêng cho khu vực /admin). */
export function AdminShell({ menu, routes }: { menu: readonly MenuEntry[]; routes: readonly RouteObject[] }) {
  const { user } = useSession()
  useEffect(() => prefetchRouteChunks(routes), [routes])
  const logout = useLogout()
  const confirm = useConfirm()
  const notify = useNotify()
  usePushSync()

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

  return <AdminLayout menu={menu} user={user} onLogout={handleLogout} loggingOut={logout.isPending} />
}
