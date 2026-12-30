import { ROUTES } from '@/constants/routes'
import { PERMISSIONS } from '@/permissions'
import type { AppRoute } from '@/types/route.types'

export const notificationsAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.telegramGroups,
    handle: {
      access: PERMISSIONS.SYSTEM.CONFIG,
      menu: { label: 'Nhóm Telegram', short: 'Telegram', icon: 'telegram', group: 'system' },
    },
    lazy: () => import('@/features/notifications/pages/TelegramGroupsPage').then((m) => ({ Component: m.TelegramGroupsPage })),
  },
]
