import { useRouteError } from 'react-router'
import { ErrorPage, type ErrorPageAction } from '@/components/feedback/ErrorPage'
import { getRouteErrorKind } from '@/components/feedback/route-error'

const home: ErrorPageAction = { label: 'Về trang chính', onClick: () => window.location.assign('/') }
const back: ErrorPageAction = { label: 'Về trang trước', onClick: () => window.history.back() }
const reload: ErrorPageAction = { label: 'Tải lại trang', onClick: () => window.location.reload() }

/** errorElement cho route: bắt lỗi render/tải chunk để không trắng màn hình. */
export function RouteErrorBoundary() {
  const error = useRouteError()
  const kind = getRouteErrorKind(error, navigator.onLine)

  return (
    <ErrorPage
      kind={kind}
      actions={kind === 404 || kind === 403 ? [home, back] : [reload, home]}
      detail={kind === 500 && error instanceof Error ? error.message : undefined}
    />
  )
}
