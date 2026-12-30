import { NEWEST_FIRST_PAGE } from '@/hooks/useListParams'
import { ROUTES } from '@/constants/routes'
import { PERMISSIONS } from '@/permissions'
import type { AppRoute } from '@/types/route.types'

const READ = PERMISSIONS.CRITERIA.READ

export const criteriaAdminRoutes: AppRoute[] = [
  {
    path: ROUTES.admin.criteriaGroups,
    handle: {
      access: READ, menu: { label: 'Nhóm tiêu chí', icon: 'criteriaGroups', group: 'catalog' },
      preload: (qc) => import('@/features/criteria/hooks/useCriteria').then((m) => qc.prefetchQuery(m.criterionGroupsQuery())),
    },
    lazy: () => import('@/features/criteria/pages/CriterionGroupPage').then((m) => ({ Component: m.CriterionGroupPage })),
  },
  {
    path: ROUTES.admin.criteria,
    handle: {
      access: READ, menu: { label: 'Tiêu chí kiểm soát', short: 'Tiêu chí', icon: 'criteria', group: 'catalog' },
      preload: (qc) => import('@/features/criteria/hooks/useCriteria').then((m) => qc.prefetchQuery(m.criteriaQuery(NEWEST_FIRST_PAGE))),
    },
    lazy: () => import('@/features/criteria/pages/CriteriaPage').then((m) => ({ Component: m.CriteriaPage })),
  },
  {
    path: ROUTES.admin.templates,
    handle: {
      access: READ, menu: { label: 'Mẫu phiếu kiểm tra', short: 'Mẫu phiếu', icon: 'templates', group: 'catalog' },
      preload: (qc) => import('@/features/criteria/hooks/useTemplates').then((m) => qc.prefetchQuery(m.templatesQuery(NEWEST_FIRST_PAGE))),
    },
    lazy: () => import('@/features/criteria/pages/TemplateListPage').then((m) => ({ Component: m.TemplateListPage })),
  },
  {
    path: ROUTES.admin.riskLevels,
    handle: { access: READ, menu: { label: 'Cấu hình rủi ro', short: 'Mức rủi ro', icon: 'riskLevels', group: 'catalog' } },
    lazy: () => import('@/features/criteria/pages/RiskLevelPage').then((m) => ({ Component: m.RiskLevelPage })),
  },
  {
    path: ROUTES.admin.riskRules,
    handle: { access: READ },
    lazy: () => import('@/features/criteria/pages/RiskRulesPage').then((m) => ({ Component: m.RiskRulesPage })),
  },
]
