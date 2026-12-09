import { ROUTES } from '@/constants/routes'
import type { AppRoute } from '@/types/route.types'

/** Mọi người đã đăng nhập đều vào được (không cần permission), không hiện trên menu. */
export const profileAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.profile,
    lazy: () => import('@/features/profile/pages/admin/ProfilePage').then((m) => ({ Component: m.ProfilePage })),
  },
]

export const profileMobileRoutes: AppRoute[] = [
  {
    path: ROUTES.qc.profile,
    lazy: () => import('@/features/profile/pages/mobile/ProfilePage').then((m) => ({ Component: m.ProfilePage })),
  },
]
