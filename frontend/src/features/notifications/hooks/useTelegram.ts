import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { notificationsApi } from '@/features/notifications/api/notification.api'
import { NOTIFICATION_KEYS } from '@/features/notifications/hooks/useNotifications'

const WAIT_INTERVAL_MS = 2500

/** Kết nối Telegram của người đang đăng nhập. Khi đã mở bot, tự hỏi lại server tới khi kết nối xong. */
export function useTelegram() {
  const queryClient = useQueryClient()
  const createLink = useMutation({ mutationFn: notificationsApi.telegramLink })
  const { data: link, reset } = createLink
  const waiting = Boolean(link)

  const { data: status, isLoading, isError } = useQuery({
    queryKey: NOTIFICATION_KEYS.telegram(),
    queryFn: notificationsApi.telegramStatus,
    staleTime: 0,
    refetchInterval: waiting ? WAIT_INTERVAL_MS : false,
    // Đang ở app Telegram thì tab này bị ẩn; quay lại là hỏi ngay.
    refetchOnWindowFocus: waiting ? 'always' : true,
  })
  const connected = status?.connected ?? false

  // Đã kết nối hoặc mã hết hạn → đóng bước chờ.
  useEffect(() => {
    if (!link) return
    if (connected) {
      reset()
      return
    }
    const timer = setTimeout(reset, Math.max(0, new Date(link.expiresAt).getTime() - Date.now()))
    return () => clearTimeout(timer)
  }, [link, connected, reset])

  const unlink = useMutation({
    mutationFn: notificationsApi.telegramUnlink,
    onSettled: () => queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.telegram() }),
  })
  const sendTest = useMutation({
    mutationFn: notificationsApi.telegramTest,
    // Bot bị chặn → server tự ngắt kết nối, cần tải lại trạng thái.
    onError: () => queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.telegram() }),
  })

  return { status, isLoading, isError, link, createLink, cancel: reset, unlink, sendTest }
}
