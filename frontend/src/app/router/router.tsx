import { Button } from 'antd'
import { createBrowserRouter } from 'react-router'
import { GuestRoute, HomeRedirect, ProtectedRoute } from '@/app/router/guards'
import { buildMenu } from '@/app/router/menu'
import { ErrorState } from '@/components/feedback/ErrorState'
import { RouteErrorBoundary } from '@/components/feedback/RouteErrorBoundary'
import { auditAdminRoutes } from '@/features/audit/audit.routes'
import { authRoutes } from '@/features/auth'
import { criteriaAdminRoutes } from '@/features/criteria'
import { dashboardRoutes } from '@/features/dashboard'
import { employeesAdminRoutes } from '@/features/employees'
import { inspectionsAdminRoutes, inspectionsMobileRoutes } from '@/features/inspections'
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
  ...criteriaAdminRoutes,
  // Nhóm "Quản trị hệ thống"
  ...permissionsAdminRoutes,
  ...rolesAdminRoutes,
  ...usersAdminRoutes,
  ...employeesAdminRoutes,
  ...auditAdminRoutes,
  // Không có trên menu: mở từ menu tài khoản
  ...profileAdminRoutes,
]
const qcRoutes = [...inspectionsMobileRoutes, ...profileMobileRoutes]
const adminMenu = buildMenu(adminRoutes)
const qcTabs = buildMenu(qcRoutes)

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorBoundary />,
    children: [
      { path: '/', element: <HomeRedirect /> },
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
      { path: '*', element: <ErrorState kind={404} extra={<Button type="primary" href="/">Về trang chính</Button>} /> },
    ],
  },
])
