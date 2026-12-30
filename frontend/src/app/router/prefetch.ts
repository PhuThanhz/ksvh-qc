import type { QueryClient } from '@tanstack/react-query'
import type { RouteObject } from 'react-router'
import type { RouteHandle } from '@/types/route.types'

const START_DELAY_MS = 800
const IDLE_TIMEOUT_MS = 1500

type Task = () => unknown

function idle(run: () => void): () => void {
  // Safari (iPad, iPhone) không có requestIdleCallback
  if (typeof window.requestIdleCallback !== 'function') {
    const id = window.setTimeout(run, 50)
    return () => window.clearTimeout(id)
  }
  const id = window.requestIdleCallback(run, { timeout: IDLE_TIMEOUT_MS })
  return () => window.cancelIdleCallback(id)
}

/**
 * Tải sẵn các trang người dùng được vào, lúc máy rảnh: code của mọi trang trước, rồi dữ liệu trang đầu (`handle.preload`).
 * Server ở xa nên mỗi lượt gọi mất vài trăm mili giây; tải trước thì bấm menu là hiện ngay.
 * Làm lần lượt từng việc để không tranh đường truyền với trang đang mở.
 */
export function prefetchRoutes(routes: readonly RouteObject[], qc: QueryClient, canOpen: (handle?: RouteHandle) => boolean): () => void {
  const allowed = routes.filter((r) => canOpen(r.handle as RouteHandle | undefined))
  const queue: Task[] = [
    ...allowed.flatMap((r) => (typeof r.lazy === 'function' ? [r.lazy as Task] : [])),
    ...allowed.flatMap((r) => {
      const preload = (r.handle as RouteHandle | undefined)?.preload
      return preload ? [() => preload(qc)] : []
    }),
  ]

  let cancelled = false
  let cancelIdle: (() => void) | undefined

  const next = () => {
    const task = queue.shift()
    if (cancelled || !task) return
    cancelIdle = idle(() => {
      // Tải sẵn hỏng thì bỏ qua: mở trang sẽ tự tải lại và báo lỗi nếu có
      void Promise.resolve().then(task).catch(() => undefined).then(next)
    })
  }
  const timer = window.setTimeout(next, START_DELAY_MS)

  return () => {
    cancelled = true
    window.clearTimeout(timer)
    cancelIdle?.()
  }
}
