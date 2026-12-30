import { NEWEST_FIRST_PAGE } from '@/hooks/useListParams'
import { createElement } from 'react'
import { Navigate } from 'react-router'
import { ROUTES } from '@/constants/routes'
import { PERMISSIONS } from '@/permissions'
import type { AppRoute } from '@/types/route.types'

export const organizationsAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.companies,
    handle: {
      preload: (qc) => import('@/features/organizations/hooks/useOrganizations').then((m) => qc.prefetchQuery(m.companiesQuery(NEWEST_FIRST_PAGE))),
      access: PERMISSIONS.ORGANIZATION.READ,
      menu: { label: 'Công ty', icon: 'companies', group: 'catalog' },
    },
    lazy: () =>
      import('@/features/organizations/pages/CompanyPage').then((m) => ({ Component: m.CompanyPage })),
  },
  {
    path: ROUTES.admin.organizations,
    handle: {
      preload: (qc) => import('@/features/organizations/hooks/useOrganizations').then((m) => qc.prefetchQuery(m.orgUnitsQuery(NEWEST_FIRST_PAGE))),
      access: PERMISSIONS.ORGANIZATION.READ,
      menu: { label: 'Nhà hàng / Phòng ban', short: 'Nhà hàng', icon: 'organizations', group: 'catalog' },
    },
    lazy: () =>
      import('@/features/organizations/pages/OrgUnitPage').then((m) => ({ Component: m.OrgUnitPage })),
  },
  {
    path: ROUTES.admin.restaurants,
    element: createElement(Navigate, { to: ROUTES.admin.organizations, replace: true }),
  },
  {
    path: ROUTES.admin.departments,
    element: createElement(Navigate, { to: ROUTES.admin.organizations, replace: true }),
  },
  {
    path: ROUTES.admin.orgUnits,
    element: createElement(Navigate, { to: ROUTES.admin.organizations, replace: true }),
  },
]
