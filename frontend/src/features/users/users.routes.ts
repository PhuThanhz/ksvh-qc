import { NEWEST_FIRST_PAGE } from '@/hooks/useListParams'
import type { AppRoute } from '@/types/route.types'
import { ROUTES } from '@/constants/routes'
import { PERMISSIONS } from '@/permissions'

export const usersAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.users,
    handle: {
      access: PERMISSIONS.USER.READ, menu: { label: 'Tài khoản người dùng', short: 'Tài khoản', icon: 'users', group: 'system' },
      preload: (qc) => import('@/features/users/hooks/useUsers').then((m) => qc.prefetchQuery(m.usersQuery(NEWEST_FIRST_PAGE))),
    },
    lazy: () => import('@/features/users/pages/UserListPage').then((m) => ({ Component: m.UserListPage })),
  },
]
