import { NEWEST_FIRST_PAGE } from '@/hooks/useListParams'
import { ROUTES } from '@/constants/routes'
import { PERMISSIONS } from '@/permissions'
import type { AppRoute } from '@/types/route.types'

/** Nằm ở nhóm "Danh mục thiết lập", ngay dưới Nhà hàng / Phòng ban. */
export const jobTitlesAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.jobTitles,
    handle: {
      access: PERMISSIONS.EMPLOYEE.READ, menu: { label: 'Chức danh', icon: 'jobTitles', group: 'catalog' },
      preload: (qc) => import('@/features/employees/hooks/useJobTitles').then((m) => qc.prefetchQuery(m.jobTitlesQuery(NEWEST_FIRST_PAGE))),
    },
    lazy: () => import('@/features/employees/pages/JobTitlePage').then((m) => ({ Component: m.JobTitlePage })),
  },
]

export const employeesAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.employees,
    handle: {
      access: PERMISSIONS.EMPLOYEE.READ, menu: { label: 'Hồ sơ nhân sự', short: 'Nhân sự', icon: 'employees', group: 'system' },
      preload: (qc) => import('@/features/employees/hooks/useEmployees').then((m) => qc.prefetchQuery(m.employeesQuery(NEWEST_FIRST_PAGE))),
    },
    lazy: () => import('@/features/employees/pages/EmployeeListPage').then((m) => ({ Component: m.EmployeeListPage })),
  },
]
