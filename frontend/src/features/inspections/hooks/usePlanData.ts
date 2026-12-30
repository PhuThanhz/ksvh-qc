import { keepPreviousData, useMutation, useQuery, useQueryClient, queryOptions } from '@tanstack/react-query'
import { plansApi } from '@/features/inspections/api/inspection.api'
import type {
  PlanCreateRequest,
  PlanListParams,
  PlanRejectRequest,
  PlanUpdateRequest,
} from '@/features/inspections/inspection.types'
import type { Id } from '@/types/common.types'
import { inspectionKeys } from './useInspectionData'

export const plansQuery = (params?: PlanListParams) => queryOptions({
  queryKey: inspectionKeys.planList(params),
  queryFn: () => plansApi.list(params),
})

export function usePlans(params?: PlanListParams) {
  return useQuery({ ...plansQuery(params), placeholderData: keepPreviousData })
}

/** Số kế hoạch từng tab; tự làm mới cùng danh sách khi gửi, duyệt, từ chối, xoá. */
export const planViewCountsQuery = () => queryOptions({
  queryKey: inspectionKeys.planViewCounts(),
  queryFn: () => plansApi.viewCounts(),
})

export function usePlanViewCounts() {
  return useQuery(planViewCountsQuery())
}

export function usePlan(id?: Id) {
  return useQuery({
    queryKey: inspectionKeys.plan(id!),
    queryFn: () => plansApi.get(id!),
    enabled: Boolean(id),
  })
}

export function useMySchedule(params?: { from?: string; to?: string }) {
  return useQuery({
    queryKey: inspectionKeys.mySchedule(params?.from, params?.to),
    queryFn: () => plansApi.mySchedule(params),
    placeholderData: keepPreviousData,
  })
}

export function useSavePlan() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id?: Id; body: PlanCreateRequest | PlanUpdateRequest }) =>
      id === undefined ? plansApi.create(body as PlanCreateRequest) : plansApi.update(id, body as PlanUpdateRequest),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.plans() }),
  })
}

export function usePlanActions() {
  const qc = useQueryClient()
  const submit = useMutation({
    mutationFn: (id: Id) => plansApi.submit(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.plans() }),
  })
  const approve = useMutation({
    mutationFn: (id: Id) => plansApi.approve(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.plans() }),
  })
  const reject = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: PlanRejectRequest }) => plansApi.reject(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.plans() }),
  })
  const remove = useMutation({
    mutationFn: (id: Id) => plansApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.plans() }),
  })
  return { submit, approve, reject, remove }
}
