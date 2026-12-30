import { api } from '@/lib/http'
import type { PageResponse } from '@/types/common.types'
import type {
  NotificationPreferenceRequest,
  NotificationPreferenceResponse,
  NotificationResponse,
  PushConfigResponse,
  PushSubscriptionRequest,
  PushTestResponse,
  TelegramGroupPurpose,
  TelegramGroupStatusResponse,
  TelegramLinkResponse,
  TelegramStatusResponse,
  UnreadCountResponse,
} from '@/features/notifications/notification.types'

const PATH = {
  pushKey: '/notifications/push/public-key',
  pushSubscriptions: '/notifications/push/subscriptions',
  pushTest: '/notifications/push/test',
  telegram: '/notifications/telegram',
  telegramGroups: '/notifications/telegram/groups',
  telegramLink: '/notifications/telegram/link',
  telegramTest: '/notifications/telegram/test',
} as const

const data = <T>(r: { data: T }) => r.data

export const notificationsApi = {
  list: (params?: { page?: number; size?: number }) =>
    api.get<PageResponse<NotificationResponse>>('/notifications', { params }).then(data),

  unreadCount: () =>
    api.get<UnreadCountResponse>('/notifications/unread-count').then(data),

  markAsRead: (id: number) =>
    api.post<NotificationResponse>(`/notifications/${id}/read`).then(data),

  markAllAsRead: () =>
    api.post<void>('/notifications/read-all').then(() => undefined),

  getPreferences: () =>
    api.get<NotificationPreferenceResponse>('/notifications/preferences').then(data),

  updatePreferences: (body: NotificationPreferenceRequest) =>
    api.put<NotificationPreferenceResponse>('/notifications/preferences', body).then(data),

  pushConfig: () => api.get<PushConfigResponse>(PATH.pushKey).then(data),

  /** Đăng ký thiết bị này cho người đang đăng nhập (máy dùng chung → chuyển sang người mới). */
  pushSubscribe: (body: PushSubscriptionRequest) =>
    api.post<void>(PATH.pushSubscriptions, body).then(() => undefined),

  pushUnsubscribe: (endpoint: string) =>
    api.delete<void>(PATH.pushSubscriptions, { data: { endpoint } }).then(() => undefined),

  pushTest: () => api.post<PushTestResponse>(PATH.pushTest).then(data),

  telegramStatus: () => api.get<TelegramStatusResponse>(PATH.telegram).then(data),

  telegramLink: () => api.post<TelegramLinkResponse>(PATH.telegramLink).then(data),

  telegramUnlink: () => api.delete<void>(PATH.telegramLink).then(() => undefined),

  telegramTest: () => api.post<void>(PATH.telegramTest).then(() => undefined),

  telegramGroups: () => api.get<TelegramGroupStatusResponse[]>(PATH.telegramGroups).then(data),

  telegramGroupLink: (purpose: TelegramGroupPurpose) =>
    api.post<TelegramLinkResponse>(`${PATH.telegramGroups}/${purpose}/link`).then(data),

  telegramGroupUnlink: (purpose: TelegramGroupPurpose) =>
    api.delete<void>(`${PATH.telegramGroups}/${purpose}/link`).then(() => undefined),

  telegramGroupTest: (purpose: TelegramGroupPurpose) =>
    api.post<void>(`${PATH.telegramGroups}/${purpose}/test`).then(() => undefined),
}
