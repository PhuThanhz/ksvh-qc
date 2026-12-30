import { createBrowserRouter, redirect } from 'react-router'
import { GuestRoute, HomeRedirect, ProtectedRoute } from '@/app/router/guards'
import { buildMenu } from '@/app/router/menu'
import { AppSplash } from '@/components/feedback/AppSplash'
import { ErrorPage } from '@/components/feedback/ErrorPage'
import { RouteErrorBoundary } from '@/components/feedback/RouteErrorBoundary'
import { ROUTES } from '@/constants/routes'
import { auditAdminRoutes } from '@/features/audit/audit.routes'
import { authRoutes } from '@/features/auth'
import { criteriaAdminRoutes } from '@/features/criteria'
import { dashboardRoutes } from '@/features/dashboard'
import { employeesAdminRoutes, jobTitlesAdminRoutes } from '@/features/employees'
import { inspectionsAdminRoutes, inspectionsMobileRoutes } from '@/features/inspections'
import { notificationsAdminRoutes } from '@/features/notifications/notifications.routes'
import { organizationsAdminRoutes } from '@/features/organizations'
import { profileAdminRoutes, profileMobileRoutes } from '@/features/profile'
import { reportsAdminRoutes } from '@/features/reports'
import { permissionsAdminRoutes, rolesAdminRoutes } from '@/features/roles'
import { usersAdminRoutes } from '@/features/users'
import { AREA_ACCESS } from '@/permissions'

/**
 * Mỗi feature tự khai báo route của mình (*.routes.ts). File này chỉ ghép lại.
 * AdminShell và MobileShell được nạp lười riêng biệt để desktop không phải tải antd-mobile.
 */
const adminRoutes = [
  ...dashboardRoutes,
  // Nhóm "Vận hành kiểm soát"
  ...inspectionsAdminRoutes,
  ...reportsAdminRoutes,
  // Nhóm "Danh mục thiết lập"
  ...organizationsAdminRoutes,
  ...jobTitlesAdminRoutes,
  ...criteriaAdminRoutes,
  // Nhóm "Quản trị hệ thống"
  ...permissionsAdminRoutes,
  ...rolesAdminRoutes,
  ...usersAdminRoutes,
  ...employeesAdminRoutes,
  ...auditAdminRoutes,
  ...notificationsAdminRoutes,
  // Không có trên menu: mở từ menu tài khoản
  ...profileAdminRoutes,
]
const qcRoutes = [...inspectionsMobileRoutes, ...profileMobileRoutes]
const adminMenu = buildMenu(adminRoutes)
const qcTabs = buildMenu(qcRoutes)

/** Đường dẫn cũ còn nằm trong thông báo và tin Telegram đã gửi: chuyển sang trang hiện tại, giữ nguyên bộ lọc. */
const legacyRedirects = [
  { path: '/admin/inspections/findings', to: ROUTES.admin.findings },
  { path: '/admin/inspections/plans', to: ROUTES.admin.plans },
].map(({ path, to }) => ({ path, loader: ({ request }: { request: Request }) => redirect(to + new URL(request.url).search) }))

export const router = createBrowserRouter([
  {
    // Lần mở đầu: giữ màn chờ tới khi tải xong code của trang, không để trống
    HydrateFallback: AppSplash,
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', element: <HomeRedirect /> },
      ...legacyRedirects,
      { element: <GuestRoute />, children: authRoutes },
      {
        element: <ProtectedRoute access={AREA_ACCESS.admin} />,
        children: [
          {
            lazy: async () => {
              const { AdminShell } = await import('@/app/router/AdminShell')
              return { Component: () => <AdminShell menu={adminMenu} routes={adminRoutes} /> }
            },
            errorElement: <RouteErrorBoundary />,
            children: adminRoutes,
          },
        ],
      },
      {
        element: <ProtectedRoute access={AREA_ACCESS.qc} />,
        children: [
          {
            lazy: async () => {
              const { MobileShell } = await import('@/app/router/MobileShell')
              return { Component: () => <MobileShell tabs={qcTabs} /> }
            },
            errorElement: <RouteErrorBoundary />,
            children: qcRoutes,
          },
        ],
      },
      { path: '*', element: <ErrorPage kind={404} /> },
    ],
  },
])
