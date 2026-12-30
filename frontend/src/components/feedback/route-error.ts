import { isRouteErrorResponse } from 'react-router'
import type { ErrorPageKind } from '@/components/feedback/ErrorPage'

/** Không tải được tệp code của trang (Chrome, Safari, Firefox báo khác nhau): thường do vừa có bản mới trên máy chủ. */
const CHUNK_ERROR = /dynamically imported module|importing a module script failed|unable to preload css/i

export function getRouteErrorKind(error: unknown, online: boolean): ErrorPageKind {
  if (isRouteErrorResponse(error)) return error.status === 404 || error.status === 403 ? error.status : 500
  if (error instanceof Error && CHUNK_ERROR.test(error.message)) return online ? 'reload' : 'offline'
  return 500
}
