import { ROUTES } from '@/constants/routes'
import { PERMISSIONS } from '@/permissions'
import type { AppRoute } from '@/types/route.types'

/** Nằm ở nhóm "Danh mục thiết lập", ngay dưới Nhà hàng / Phòng ban. */
export const jobTitlesAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.jobTitles,
    handle: { access: PERMISSIONS.EMPLOYEE.READ, menu: { label: 'Chức danh', icon: 'jobTitles', group: 'catalog' } },
    lazy: () => import('@/features/employees/pages/JobTitlePage').then((m) => ({ Component: m.JobTitlePage })),
  },
]

export const employeesAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.employees,
    handle: { access: PERMISSIONS.EMPLOYEE.READ, menu: { label: 'Hồ sơ nhân sự', icon: 'employees', group: 'system' } },
    lazy: () => import('@/features/employees/pages/EmployeeListPage').then((m) => ({ Component: m.EmployeeListPage })),
  },
]
