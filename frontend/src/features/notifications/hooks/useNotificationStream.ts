import { useQueryClient } from '@tanstack/react-query'
import { App } from 'antd'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { useSessionStore } from '@/features/auth/store/session.store'
import { inspectionKeys } from '@/features/inspections/hooks/useInspectionData'
import { NOTIFICATION_KEYS } from '@/features/notifications/hooks/useNotifications'
import type { NotificationResponse, NotificationType } from '@/features/notifications/notification.types'
import { api } from '@/lib/http'

export const URGENT_NOTIFICATION_TYPES: ReadonlySet<NotificationType> = new Set([
  'FINDING_M4_ALERT',
  'FINDING_OVERDUE',
  'APPEAL_MEETING_REQUIRED',
  'FINDING_REMINDER_DUE',
])

const BASE_RETRY_MS = 2_000
const MAX_RETRY_MS = 30_000

/**
 * Kết nối SSE tới `/api/v1/notifications/stream` kèm JWT (qua fetch stream)
 * để cập nhật chuông real-time < 1 giây và hiện toast nổi khi có thông báo mới.
 */
export function useNotificationStream(): boolean {
  const accessToken = useSessionStore((s) => s.accessToken)
  const queryClient = useQueryClient()
  const { notification } = App.useApp()
  const navigate = useNavigate()
  const [connected, setConnected] = useState(false)

  useEffect(() => {
    if (!accessToken) return

    let cancelled = false
    let retryMs = BASE_RETRY_MS
    let retryTimer: number | undefined
    let controller: AbortController | null = null

    const baseUrl = (api.defaults.baseURL ?? '/api/v1').replace(/\/+$/, '')
    const streamUrl = `${baseUrl}/notifications/stream`

    const handleNotification = (payload: NotificationResponse) => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATION_KEYS.all })
      if (payload.type === 'INSPECTION_ASSIGNED') {
        void queryClient.invalidateQueries({ queryKey: inspectionKeys.myTasks() })
      }
      const isUrgent = URGENT_NOTIFICATION_TYPES.has(payload.type)
      const openToast = isUrgent ? notification.warning : notification.info
      openToast({
        title: payload.title,
        description: payload.body,
        placement: 'topRight',
        duration: isUrgent ? 7 : 4.5,
        style: { cursor: payload.link ? 'pointer' : 'default' },
        onClick: () => {
          if (payload.link) void navigate(payload.link)
        },
      })
    }

    const connect = async () => {
      if (cancelled) return
      controller = new AbortController()
      try {
        const res = await fetch(streamUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'text/event-stream',
          },
          signal: controller.signal,
        })
        if (!res.ok || !res.body) {
          throw new Error(`SSE status ${res.status}`)
        }
        setConnected(true)
        retryMs = BASE_RETRY_MS

        const reader = res.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (!cancelled) {
          const { value, done } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const blocks = buffer.split(/\r?\n\r?\n/)
          buffer = blocks.pop() ?? ''

          for (const block of blocks) {
            let eventName = 'message'
            const dataLines: string[] = []
            for (const line of block.split(/\r?\n/)) {
              if (!line || line.startsWith(':')) continue
              if (line.startsWith('event:')) eventName = line.slice(6).trim()
              else if (line.startsWith('data:')) dataLines.push(line.slice(5).trim())
            }
            if (eventName === 'notification' && dataLines.length > 0) {
              try {
                const parsed = JSON.parse(dataLines.join('\n')) as NotificationResponse
                handleNotification(parsed)
              } catch {
                // Bỏ qua frame không hợp lệ
              }
            }
          }
        }
      } catch {
        // Bỏ qua lỗi abort hoặc rớt mạng tạm thời -> tự kết nối lại bên dưới
      } finally {
        setConnected(false)
        if (!cancelled) {
          retryTimer = window.setTimeout(() => void connect(), retryMs)
          retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
        }
      }
    }

    void connect()

    return () => {
      cancelled = true
      setConnected(false)
      if (retryTimer !== undefined) window.clearTimeout(retryTimer)
      controller?.abort()
    }
  }, [accessToken, navigate, notification, queryClient])

  return Boolean(accessToken) && connected
}
