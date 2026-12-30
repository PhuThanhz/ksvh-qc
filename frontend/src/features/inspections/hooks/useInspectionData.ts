import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient, queryOptions } from '@tanstack/react-query'
import { inspectionsApi } from '@/features/inspections/api/inspection.api'
import type {
  InspectionCancelRequest,
  InspectionCheckinRequest,
  InspectionCreateRequest,
  InspectionBatchCreateRequest,
  InspectionItemResponse,
  InspectionListParams,
  InspectionResponse,
  InspectionSubmitRequest,
} from '@/features/inspections/inspection.types'
import type { Id } from '@/types/common.types'

export * from './usePlanData'
export * from './useFindingData'

export const inspectionKeys = {
  all: ['inspections'] as const,
  plans: () => [...inspectionKeys.all, 'plans'] as const,
  planList: (params?: object) => [...inspectionKeys.plans(), 'list', params] as const,
  planViewCounts: () => [...inspectionKeys.plans(), 'view-counts'] as const,
  inspectorSchedule: (from?: string, to?: string, excludePlanId?: number) =>
    [...inspectionKeys.plans(), 'inspector-schedule', from, to, excludePlanId] as const,
  mySchedule: (from?: string, to?: string) =>
    [...inspectionKeys.plans(), 'my-schedule', from, to] as const,
  plan: (id: Id) => [...inspectionKeys.plans(), 'detail', id] as const,

  inspections: () => [...inspectionKeys.all, 'records'] as const,
  inspectionList: (params?: object) => [...inspectionKeys.inspections(), 'list', params] as const,
  inspectionCounts: () => [...inspectionKeys.inspections(), 'counts'] as const,
  myTasks: () => [...inspectionKeys.inspections(), 'my-tasks'] as const,
  mySubmissionsToday: () => [...inspectionKeys.inspections(), 'my-submissions-today'] as const,
  teamTasks: () => [...inspectionKeys.inspections(), 'team-tasks'] as const,
  inspection: (id: Id) => [...inspectionKeys.inspections(), 'detail', id] as const,
  items: (id: Id) => [...inspectionKeys.inspections(), 'items', id] as const,

  findings: () => [...inspectionKeys.all, 'findings'] as const,
  findingList: (params?: Record<string, unknown>) => [...inspectionKeys.findings(), 'list', params] as const,
  finding: (id: Id) => [...inspectionKeys.findings(), 'detail', id] as const,
  priorFindings: (inspectionId: Id) => [...inspectionKeys.findings(), 'prior', inspectionId] as const,
  pendingReviews: () => [...inspectionKeys.findings(), 'pending-reviews'] as const,
  appealPanel: (id: Id) => [...inspectionKeys.findings(), 'appeal-panel', id] as const,
  candidateReviewers: (id: Id) => [...inspectionKeys.findings(), 'candidates', id] as const,
}

export const inspectionsQuery = (params?: InspectionListParams) => queryOptions({
  queryKey: inspectionKeys.inspectionList(params),
  queryFn: () => inspectionsApi.list(params),
})

export function useInspections(params?: InspectionListParams, enabled = true) {
  return useQuery({ ...inspectionsQuery(params), placeholderData: keepPreviousData, enabled })
}

/** Số phiếu từng tab; làm mới cùng danh sách khi tạo, huỷ, nộp, xác nhận. */
export const inspectionCountsQuery = () => queryOptions({
  queryKey: inspectionKeys.inspectionCounts(),
  queryFn: inspectionsApi.counts,
})

export function useInspectionCounts() {
  return useQuery(inspectionCountsQuery())
}

export function useInspectionHistory(inspectorId: number | undefined, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: [...inspectionKeys.inspections(), 'history', inspectorId],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => inspectionsApi.list({ inspectorId, page: pageParam, size: 80 }),
    getNextPageParam: (lastPage, _pages, page) => page + 1 < lastPage.totalPages ? page + 1 : undefined,
    enabled,
  })
}

export function useAcceptInspection() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: Id) => inspectionsApi.accept(id),
    onSuccess: (inspection) => {
      qc.setQueryData(inspectionKeys.inspection(inspection.id), inspection)
      qc.setQueryData<InspectionResponse[]>(inspectionKeys.myTasks(), (tasks) => tasks?.map((task) =>
        task.id === inspection.id ? { ...task, acceptedAt: inspection.acceptedAt, status: inspection.status } : task,
      ))
      void qc.invalidateQueries({ queryKey: inspectionKeys.inspections() })
    },
  })
}

export function useMyTasks(enabled = true) {
  return useQuery({
    queryKey: inspectionKeys.myTasks(),
    queryFn: () => inspectionsApi.myTasks(),
    enabled,
  })
}

export function useMySubmissionsToday(enabled: boolean) {
  return useQuery({
    queryKey: inspectionKeys.mySubmissionsToday(),
    queryFn: inspectionsApi.mySubmissionsToday,
    staleTime: 0,
    refetchInterval: 60_000,
    enabled,
  })
}

/** Phiếu được giao / đang chấm của cả đội – chỉ gọi khi có quyền xem tất cả phiếu. */
export function useTeamTasks(enabled: boolean) {
  return useQuery({
    queryKey: inspectionKeys.teamTasks(),
    queryFn: () => inspectionsApi.teamTasks(),
    enabled,
  })
}

export function useInspection(id: Id | undefined) {
  return useQuery({
    queryKey: inspectionKeys.inspection(id ?? 0),
    queryFn: () => inspectionsApi.get(id ?? 0),
    enabled: id !== undefined && id > 0,
  })
}

/** Xếp các tiêu chí cùng nhóm liền nhau (giữ thứ tự gốc) để số thứ tự trên màn hình chạy liền 1, 2, 3… */
function groupItems(items: InspectionItemResponse[]): InspectionItemResponse[] {
  const groups = new Map<string, InspectionItemResponse[]>()
  for (const item of items) {
    const key = item.groupName || 'Khác'
    const list = groups.get(key)
    if (list) list.push(item)
    else groups.set(key, [item])
  }
  return [...groups.values()].flat()
}

export function useInspectionItems(id: Id | undefined) {
  return useQuery({
    queryKey: inspectionKeys.items(id ?? 0),
    queryFn: () => inspectionsApi.getItems(id ?? 0),
    select: groupItems,
    enabled: id !== undefined && id > 0,
  })
}

export function useInspectionCheckin() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: Id; body: InspectionCheckinRequest }) => inspectionsApi.checkin(id, body),
    onSuccess: (inspection) => {
      qc.setQueryData(inspectionKeys.inspection(inspection.id), inspection)
      void qc.invalidateQueries({ queryKey: inspectionKeys.inspections() })
      void qc.invalidateQueries({ queryKey: inspectionKeys.plans() })
    },
  })
}

export function useInspectionMutations() {
  const qc = useQueryClient()
  const create = useMutation({
    mutationFn: (body: InspectionCreateRequest) => inspectionsApi.create(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.inspections() }),
  })
  const createBatch = useMutation({
    mutationFn: (body: InspectionBatchCreateRequest) => inspectionsApi.createBatch(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.inspections() }),
  })
  const submit = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: InspectionSubmitRequest }) => inspectionsApi.submit(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: inspectionKeys.inspections() })
      qc.invalidateQueries({ queryKey: inspectionKeys.findings() })
    },
  })
  const cancel = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: InspectionCancelRequest }) => inspectionsApi.cancel(id, body),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.inspections() }),
  })
  const acknowledge = useMutation({
    mutationFn: (id: Id) => inspectionsApi.acknowledge(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: inspectionKeys.inspections() }),
  })
  return { create, createBatch, submit, cancel, acknowledge }
}
