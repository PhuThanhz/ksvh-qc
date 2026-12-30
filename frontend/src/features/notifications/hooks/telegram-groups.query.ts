import { notificationsApi } from '@/features/notifications/api/notification.api'
import { NOTIFICATION_KEYS } from '@/features/notifications/hooks/useNotifications'

/** Trạng thái các nhóm Telegram, dùng chung cho trang và từng thẻ. */
export const telegramGroupsQuery = {
  queryKey: NOTIFICATION_KEYS.telegramGroups(),
  queryFn: notificationsApi.telegramGroups,
}
