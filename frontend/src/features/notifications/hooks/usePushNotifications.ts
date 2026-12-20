import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useState } from 'react'
import { notificationsApi } from '@/features/notifications/api/notification.api'
import { NOTIFICATION_KEYS } from '@/features/notifications/hooks/useNotifications'
import {
  getPushStatus,
  onPushMessage,
  subscribeDevice,
  unsubscribeDevice,
  type PushStatus,
} from '@/lib/pwa/push'

const PUSH_CONFIG_KEY = ['notifications', 'push-config'] as const

function usePushConfig() {
  return useQuery({
    queryKey: PUSH_CONFIG_KEY,
    queryFn: () => notificationsApi.pushConfig(),
    staleTime: Infinity,
  })
}

/** Trạng thái & thao tác thông báo đẩy của thiết bị đang dùng (bật/tắt/gửi thử). */
export function usePushNotifications() {
  const queryClient = useQueryClient()
  const { data: config, isLoading: configLoading } = usePushConfig()
  const [status, setStatus] = useState<PushStatus | 'loading'>('loading')

  const refresh = useCallback(() => {
    void getPushStatus().then(setStatus)
  }, [])

  useEffect(refresh, [refresh])

  const invalidatePrefs = () => queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.preferences() })

  /** Gọi từ thao tác bấm của người dùng (bắt buộc để trình duyệt cho hỏi quyền). */
  const enable = useMutation({
    mutationFn: async () => {
      if (!config?.enabled) throw new Error('Máy chủ chưa bật thông báo đẩy')
      const device = await subscribeDevice(config.publicKey, true)
      if (!device) return false
      await notificationsApi.pushSubscribe(device)
      return true
    },
    onSettled: () => {
      refresh()
      void invalidatePrefs()
    },
  })

  const disable = useMutation({
    mutationFn: async () => {
      const endpoint = await unsubscribeDevice()
      if (endpoint) await notificationsApi.pushUnsubscribe(endpoint)
    },
    onSettled: () => {
      refresh()
      void invalidatePrefs()
    },
  })

  const sendTest = useMutation({ mutationFn: () => notificationsApi.pushTest() })

  return {
    serverEnabled: config?.enabled ?? false,
    status: configLoading ? 'loading' : status,
    enable,
    disable,
    sendTest,
  }
}

/**
 * Chạy ngầm trong shell sau đăng nhập:
 * - Thiết bị đã cho phép từ trước → đăng ký lại cho người đang đăng nhập (máy dùng chung, đổi khoá server).
 * - Service worker báo có push mới → làm mới chuông ngay.
 */
export function usePushSync() {
  const queryClient = useQueryClient()
  const { data: config } = usePushConfig()

  useEffect(() => {
    if (!config?.enabled) return
    void subscribeDevice(config.publicKey, false)
      .then((device) => (device ? notificationsApi.pushSubscribe(device) : undefined))
      .catch(() => undefined)
  }, [config])

  useEffect(
    () => onPushMessage(() => void queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all })),
    [queryClient],
  )
}

/** Thời gian tối đa đăng xuất phải chờ bước gỡ thiết bị. */
const UNREGISTER_TIMEOUT_MS = 800

/** Trước khi đăng xuất: gỡ thiết bị này để người sau dùng chung máy không nhận thông báo của mình. */
export async function unregisterPushDevice(): Promise<void> {
  const work = (async () => {
    const endpoint = await unsubscribeDevice()
    if (endpoint) await notificationsApi.pushUnsubscribe(endpoint).catch(() => undefined)
  })()
  // Không để đăng xuất bị treo vì mạng chậm.
  await Promise.race([work.catch(() => undefined), new Promise((r) => setTimeout(r, UNREGISTER_TIMEOUT_MS))])
}
