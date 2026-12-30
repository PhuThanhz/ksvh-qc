import { Navigate, Outlet, useLocation, useMatches } from 'react-router'
import { ErrorPage } from '@/components/feedback/ErrorPage'
import { EnterApp } from '@/app/router/EnterApp'
import { getLandingPath } from '@/app/router/landing'
import { AppSplash } from '@/components/feedback/AppSplash'
import { ROUTES } from '@/constants/routes'
import { useSession } from '@/features/auth'
import { getHomePath, satisfies, type AccessRule } from '@/permissions'
import type { RouteHandle } from '@/types/route.types'

/**
 * Bảo vệ khu vực cần đăng nhập. Kiểm tra:
 * 1. đã đăng nhập (chưa → /login?redirect=...),
 * 2. quyền vào khu vực (access),
 * 3. quyền của MỌI route đang khớp (handle.access).
 * Đây chỉ là trải nghiệm; backend vẫn kiểm tra quyền ở từng API.
 */
export function ProtectedRoute({ access }: { access?: AccessRule }) {
  const { status, user } = useSession()
  const location = useLocation()
  const matches = useMatches()

  if (status === 'bootstrapping') return <AppSplash />
  if (status === 'anonymous' || !user) {
    const redirect = encodeURIComponent(location.pathname + location.search)
    return <Navigate to={`${ROUTES.login}?redirect=${redirect}`} replace />
  }
  if (!satisfies(user, access)) return <Navigate to={getHomePath(user)} replace />

  const denied = matches.some((m) => !satisfies(user, (m.handle as RouteHandle | undefined)?.access))
  if (denied) return <ErrorPage kind={403} />
  return <Outlet />
}

/** Trang chỉ dành cho người chưa đăng nhập (login). Đã đăng nhập → chuyển vào trang chủ (xem getLandingPath). */
export function GuestRoute() {
  const { status, user } = useSession()
  const location = useLocation()

  if (status === 'bootstrapping') return <AppSplash />
  if (status === 'authenticated' && user) {
    return <EnterApp to={getLandingPath(user, new URLSearchParams(location.search).get('redirect'))} />
  }
  return <Outlet />
}

/** "/" → trang chủ theo quyền. */
export function HomeRedirect() {
  const { status, user } = useSession()
  if (status === 'bootstrapping') return <AppSplash />
  return <Navigate to={user ? getHomePath(user) : ROUTES.login} replace />
}
