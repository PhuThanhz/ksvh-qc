import { keepPreviousData, useMutation, useQuery, useQueryClient, queryOptions } from '@tanstack/react-query'
import { STALE_CATALOG_MS } from '@/constants/app.constants'
import { companiesApi, orgUnitsApi, restaurantAssignmentsApi } from '@/features/organizations/api/organizations.api'
import { organizationKeys } from '@/features/organizations/api/organizations.keys'
import type {
  CompanyListParams,
  CompanyPayload,
  OrgUnitListParams,
  OrgUnitPayload,
  RestaurantAssignmentPayload,
} from '@/features/organizations/organizations.types'
import type { Id } from '@/types/common.types'

export const companiesQuery = (params: CompanyListParams) => queryOptions({
  queryKey: organizationKeys.companies(params),
  queryFn: () => companiesApi.list(params),
  staleTime: STALE_CATALOG_MS,
})

export function useCompanies(params: CompanyListParams, enabled = true) {
  return useQuery({ ...companiesQuery(params), enabled, placeholderData: keepPreviousData })
}

export const orgUnitsQuery = (params: OrgUnitListParams) => queryOptions({
  queryKey: organizationKeys.orgUnits(params),
  queryFn: () => orgUnitsApi.list(params),
  staleTime: STALE_CATALOG_MS,
})

export function useOrgUnits(params: OrgUnitListParams, enabled = true) {
  return useQuery({ ...orgUnitsQuery(params), enabled, placeholderData: keepPreviousData })
}

/** Tạo mới (id = undefined) hoặc cập nhật công ty. Đổi công ty ảnh hưởng tên hiển thị ở đơn vị nên làm mới cả module. */
export function useSaveCompany() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: Id; body: CompanyPayload }) =>
      id === undefined ? companiesApi.create(body) : companiesApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: organizationKeys.all }),
  })
}

export function useDeleteCompany() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: Id) => companiesApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: organizationKeys.all }),
  })
}

export function useSaveOrgUnit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: Id; body: OrgUnitPayload }) =>
      id === undefined ? orgUnitsApi.create(body) : orgUnitsApi.update(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: organizationKeys.all }),
  })
}

export function useDeleteOrgUnit() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: Id) => orgUnitsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: organizationKeys.all }),
  })
}

/** Nhà hàng người dùng đang phụ trách (CHT / OBM). */
export function useRestaurantAssignment(userId: Id | undefined, enabled = true) {
  return useQuery({
    queryKey: organizationKeys.assignment(Number(userId)),
    queryFn: () => restaurantAssignmentsApi.get(userId as Id),
    enabled: enabled && userId !== undefined,
  })
}

/** Thay toàn bộ danh sách nhà hàng phụ trách; nhà hàng đổi CHT/OBM nên làm mới cả module. */
export function useSaveRestaurantAssignment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userId, body }: { userId: Id; body: RestaurantAssignmentPayload }) =>
      restaurantAssignmentsApi.replace(userId, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: organizationKeys.all }),
  })
}
