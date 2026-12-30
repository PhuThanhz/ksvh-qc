import { BellFilled } from '@ant-design/icons'
import { useQueryClient } from '@tanstack/react-query'
import { App } from 'antd'
import { createElement, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { refreshSession, useSessionStore } from '@/features/auth'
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
 * Server trả 401 (access token hết hạn): làm mới token qua cơ chế chung của app; store đổi token thì effect tự
 * kết nối lại. Làm mới thất bại (phiên đã hết) hoặc token vừa làm mới vẫn bị 401 thì dừng, không thử lại mãi.
 */
export function useNotificationStream(): boolean {
  const accessToken = useSessionStore((s) => s.accessToken)
  const queryClient = useQueryClient()
  const { notification } = App.useApp()
  const navigate = useNavigate()
  const [connected, setConnected] = useState(false)
  // Token do chính hook này vừa làm mới sau 401; nằm ngoài effect để không bị reset khi effect chạy lại.
  const refreshedTokenRef = useRef<string | null>(null)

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
      // Người khác vừa xử lý xong việc liên quan: danh sách và chi tiết đang mở tự lấy dữ liệu mới
      void queryClient.invalidateQueries({ queryKey: inspectionKeys.all })
      const isUrgent = URGENT_NOTIFICATION_TYPES.has(payload.type)
      notification.open({
        key: `notif-${payload.id}`,
        title: payload.title,
        // Tin gộp: dòng đầu là sự kiện vừa xảy ra
        description: payload.body.split('\n')[0],
        icon: createElement('span', { className: `toast-icon toast-icon--${isUrgent ? 'warning' : 'info'}` }, createElement(BellFilled)),
        className: 'app-toast app-toast--incoming',
        placement: 'topRight',
        duration: isUrgent ? 10 : 6,
        onClick: () => {
          notification.destroy(`notif-${payload.id}`)
          if (payload.link) void navigate(payload.link)
        },
      })
    }

    const scheduleRetry = () => {
      retryTimer = window.setTimeout(() => void connect(), retryMs)
      retryMs = Math.min(retryMs * 2, MAX_RETRY_MS)
    }

    const handleUnauthorized = async () => {
      // Token vừa làm mới mà server vẫn từ chối → dừng, tránh vòng lặp 401 → làm mới → 401
      if (refreshedTokenRef.current === accessToken) return
      try {
        const token = await refreshSession()
        // null: phiên đã hết, store xoá token và effect tự dọn dẹp
        if (!token) return
        // Ghi trước khi kiểm tra cancelled: refreshSession cập nhật store (effect đã dọn dẹp) trước khi resolve
        refreshedTokenRef.current = token
        if (cancelled) return
        // Token mới khác token hiện tại → store đổi, effect chạy lại và tự kết nối; trùng thì thử lại ở đây
        if (token === accessToken) scheduleRetry()
      } catch {
        // Lỗi mạng khi làm mới: thử lại theo backoff, không đăng xuất người dùng
        if (!cancelled) scheduleRetry()
      }
    }

    const connect = async () => {
      if (cancelled) return
      controller = new AbortController()
      let unauthorized = false
      try {
        const res = await fetch(streamUrl, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Accept: 'text/event-stream',
          },
          signal: controller.signal,
        })
        if (res.status === 401) {
          // Không `return` ở đây: phải đi qua đoạn sau finally để làm mới token
          unauthorized = true
          void res.body?.cancel()
          throw new Error('SSE status 401')
        }
        if (!res.ok || !res.body) {
          throw new Error(`SSE status ${res.status}`)
        }
        setConnected(true)
        retryMs = BASE_RETRY_MS
        // Đã kết nối được: 401 về sau (token hết hạn khi kết nối lại) lại được phép làm mới
        refreshedTokenRef.current = null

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
      }
      if (cancelled) return
      if (unauthorized) await handleUnauthorized()
      else scheduleRetry()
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
