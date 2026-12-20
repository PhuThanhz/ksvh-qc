import { useQueries } from '@tanstack/react-query'
import { findingsApi } from '@/features/inspections/api/inspection.api'
import { byUrgency, storeGroupOf, type StoreFindingGroup } from '@/features/inspections/components/mobile/findingGroups'
import { inspectionKeys, useInspections } from '@/features/inspections/hooks/useInspectionData'
import type { FindingStatus } from '@/features/inspections/inspection.types'

const ACTIVE_STATUSES = ['OPEN', 'CONFIRMED', 'REMEDIATING', 'APPEALED', 'APPEAL_MEETING', 'PENDING_VERIFICATION'] as const satisfies readonly FindingStatus[]
/** Máy chủ cho tối đa 100 dòng mỗi trang. */
const SIZE = 100

/**
 * Việc của Cửa hàng trưởng: mọi lỗi chưa xong và biên bản chờ xác nhận.
 * Hỏi riêng từng trạng thái để lỗi cũ chưa xử lý không bị lỗi mới đẩy ra khỏi trang đầu.
 */
export function useStoreWork(enabled: boolean) {
  const findings = useQueries({
    queries: ACTIVE_STATUSES.map((status) => {
      const params = { status, page: 0, size: SIZE, sort: 'deadlineDate,asc' }
      return { queryKey: inspectionKeys.findingList(params), queryFn: () => findingsApi.list(params), enabled }
    }),
  })
  const reports = useInspections({ status: 'AWAITING_ACK', page: 0, size: SIZE }, enabled)

  const totals = { respond: 0, remediate: 0, waiting: 0, done: 0 } satisfies Record<StoreFindingGroup, number>
  findings.forEach(({ data }, index) => { totals[storeGroupOf(ACTIVE_STATUSES[index]!)] += data?.totalItems ?? 0 })

  return {
    activeFindings: findings.flatMap(({ data }) => data?.items ?? []).sort(byUrgency),
    totals,
    awaitingReports: reports.data?.items ?? [],
    awaitingTotal: reports.data?.totalItems ?? 0,
    isLoading: findings.some((query) => query.isLoading) || reports.isLoading,
    isError: findings.some((query) => query.isError) || reports.isError,
    refetch: () => Promise.all([...findings.map((query) => query.refetch()), reports.refetch()]),
  }
}

export type StoreWork = ReturnType<typeof useStoreWork>
