import type { FindingFocus } from '@/types/finding-focus.types'
import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { findingsApi } from '@/features/inspections/api/inspection.api'
import type {
  AppealReviewRequest,
  AppealReviewersAddRequest,
  FindingAppealRequest,
  FindingConcludeAppealRequest,
  FindingStatus,
  FindingSubmitRemediationRequest,
  FindingVerifyRequest,
} from '@/features/inspections/inspection.types'
import type { Id } from '@/types/common.types'
import { inspectionKeys } from './useInspectionData'

export function useFindings(params?: {
  keyword?: string
  restaurantId?: number
  inspectionId?: number
  status?: FindingStatus
  focus?: FindingFocus
  page?: number
  size?: number
}) {
  return useQuery({
    queryKey: inspectionKeys.findingList(params),
    queryFn: () => findingsApi.list(params),
    placeholderData: keepPreviousData,
  })
}

export function useFindingHistory(enabled: boolean) {
  return useInfiniteQuery({
    queryKey: [...inspectionKeys.findings(), 'history'],
    initialPageParam: 0,
    queryFn: ({ pageParam }) => findingsApi.list({ page: pageParam, size: 80 }),
    getNextPageParam: (lastPage, _pages, page) => page + 1 < lastPage.totalPages ? page + 1 : undefined,
    enabled,
  })
}

export function useFinding(id?: Id) {
  return useQuery({
    queryKey: inspectionKeys.finding(id!),
    queryFn: () => findingsApi.get(id!),
    enabled: !!id,
  })
}

export function usePendingReviews(enabled = true) {
  return useQuery({
    enabled,
    queryKey: inspectionKeys.pendingReviews(),
    queryFn: () => findingsApi.pendingReviews(),
  })
}

/** Người hệ thống sẽ tự giao xét khiếu nại, cho Cửa hàng trưởng xem trước khi gửi. */
export function useAppealPanel(id?: Id) {
  return useQuery({
    queryKey: inspectionKeys.appealPanel(id ?? 0),
    queryFn: () => findingsApi.appealPanel(id ?? 0),
    enabled: !!id && id > 0,
  })
}

export function useCandidateReviewers(id?: Id) {
  return useQuery({
    queryKey: inspectionKeys.candidateReviewers(id ?? 0),
    queryFn: () => findingsApi.candidateReviewers(id ?? 0),
    enabled: !!id && id > 0,
  })
}

export function useFindingMutations() {
  const qc = useQueryClient()
  const invalidate = () => qc.invalidateQueries({ queryKey: inspectionKeys.findings() })

  const confirm = useMutation({
    mutationFn: (id: Id) => findingsApi.confirm(id),
    onSuccess: invalidate,
  })
  const appeal = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: FindingAppealRequest }) => findingsApi.appeal(id, body),
    onSuccess: invalidate,
  })
  const addReviewers = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: AppealReviewersAddRequest }) => findingsApi.addReviewers(id, body),
    onSuccess: invalidate,
  })
  const submitReview = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: AppealReviewRequest }) => findingsApi.submitReview(id, body),
    onSuccess: invalidate,
  })
  const concludeAppeal = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: FindingConcludeAppealRequest }) => findingsApi.concludeAppeal(id, body),
    onSuccess: invalidate,
  })
  const submitRemediation = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: FindingSubmitRemediationRequest }) => findingsApi.submitRemediation(id, body),
    onSuccess: invalidate,
  })
  const verify = useMutation({
    mutationFn: ({ id, body }: { id: Id; body: FindingVerifyRequest }) => findingsApi.verify(id, body),
    onSuccess: invalidate,
  })

  return { confirm, appeal, addReviewers, submitReview, concludeAppeal, submitRemediation, verify }
}
