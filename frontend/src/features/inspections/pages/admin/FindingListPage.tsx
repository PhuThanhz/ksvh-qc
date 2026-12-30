import { DownloadOutlined } from '@ant-design/icons'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Button, Flex } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { PageContainer } from '@/components/layout/PageContainer'
import { ViewTabs } from '@/components/layout/ViewTabs'
import { FindingActionModal, type FindingActionType } from '@/features/inspections/components/FindingActionModal'
import {
  FindingBatchActionModal,
  type BatchActionType,
} from '@/features/inspections/components/FindingBatchActionModal'
import { FindingBatchToolbar } from '@/features/inspections/components/FindingBatchToolbar'
import { FindingDetailModal } from '@/features/inspections/components/FindingDetailModal'
import { FindingListFilterBar } from '@/features/inspections/components/FindingListFilterBar'
import { findingStatusTabs } from '@/features/inspections/constants/status'
import { FindingTable } from '@/features/inspections/components/FindingTable'
import { useFindings, usePendingReviews } from '@/features/inspections/hooks/useInspectionData'
import type { FindingResponse, FindingStatus } from '@/features/inspections/inspection.types'
import { exportFindingsToCsv } from '@/features/inspections/utils/finding-export'
import { useOrgUnits } from '@/features/organizations/hooks/useOrganizations'
import { useLinkedDetail } from '@/hooks/useLinkedDetail'
import { useListParams } from '@/hooks/useListParams'
import { PERMISSIONS, usePermission } from '@/permissions'
import type { FindingFocus } from '@/types/finding-focus.types'

interface Filters extends Record<string, unknown> {
  keyword?: string
  restaurantId?: number
  inspectionId?: number
  status?: FindingStatus | 'PENDING_REVIEW'
  focus?: FindingFocus
}

export function FindingListPage() {
  const [searchParams] = useSearchParams()
  // Bộ lọc mở sẵn từ link ở Tổng quan và thông báo; chỉ đọc lúc vào trang.
  const [initialFilters] = useState<Filters>(() => ({
    status: (searchParams.get('status') as Filters['status']) ?? undefined,
    focus: (searchParams.get('focus') as FindingFocus) ?? undefined,
    restaurantId: Number(searchParams.get('restaurantId')) || undefined,
    inspectionId: Number(searchParams.get('inspectionId')) || undefined,
  }))

  const { params, filters, setFilter, setFilters, onTableChange, activeFilterCount } =
    useListParams<Filters>(initialFilters)

  const isPendingReviewTab = filters.status === 'PENDING_REVIEW'
  const queryParams = useMemo(
    () => ({ ...params, status: isPendingReviewTab ? undefined : (params.status as FindingStatus) }),
    [params, isPendingReviewTab],
  )
  const findings = useFindings(queryParams)
  const pendingReviews = usePendingReviews()
  const restaurants = useOrgUnits({ unitType: 'RESTAURANT', page: 0, size: 200, active: true })

  const { can } = usePermission()
  const canRespond = can(PERMISSIONS.FINDING.RESPOND)
  const canVerify = can(PERMISSIONS.FINDING.VERIFY)

  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [selectedFindingId, setSelectedFindingId] = useLinkedDetail('finding')
  const [batchAction, setBatchAction] = useState<BatchActionType | undefined>()
  const [actionState, setActionState] = useState<{
    open: boolean
    action?: FindingActionType
    finding?: FindingResponse
  }>({ open: false })

  const activeQuery = isPendingReviewTab ? pendingReviews : findings
  const currentList = isPendingReviewTab ? pendingReviews.data : findings.data?.items
  const selectedFindings = useMemo(() => {
    const keySet = new Set(selectedRowKeys)
    return (currentList ?? []).filter((f) => keySet.has(f.id))
  }, [currentList, selectedRowKeys])

  const canBatchConfirm =
    canRespond && selectedFindings.length > 0 && selectedFindings.every((f) => f.status === 'OPEN')
  const canBatchVerify =
    canVerify &&
    selectedFindings.length > 0 &&
    selectedFindings.every((f) => f.status === 'PENDING_VERIFICATION')

  const onSearch = useCallback((kw: string) => setFilter('keyword', kw || undefined), [setFilter])
  const onFilterTab = useCallback(
    (tab: string) => {
      setSelectedRowKeys([])
      setFilter('status', tab === 'ALL' ? undefined : (tab as FindingStatus))
    },
    [setFilter],
  )

  const onTriggerAction = useCallback((finding: FindingResponse, action: FindingActionType) => {
    setActionState({ open: true, action, finding })
  }, [])

  return (
    <PageContainer
      title="Khắc phục điểm không phù hợp"
      headerExtra={
        <Button
          className="btn-tint-excel"
          icon={<DownloadOutlined />}
          onClick={() => exportFindingsToCsv(findings.data?.items ?? [])}
          disabled={!findings.data?.items?.length}
        >
          Xuất CSV
        </Button>
      }
    >
      <Flex vertical gap={16}>
        <FindingListFilterBar
          keyword={filters.keyword}
          restaurantId={filters.restaurantId}
          status={filters.status as FindingStatus}
          activeFilterCount={activeFilterCount}
          restaurants={restaurants.data?.items ?? []}
          onSearch={onSearch}
          onFilterStatus={(v) => setFilter('status', v)}
          onFilterRestaurant={(v) => setFilter('restaurantId', v)}
          focus={filters.focus}
          onFilterFocus={(v) => setFilter('focus', v)}
          onReset={() => setFilters({ keyword: undefined, restaurantId: undefined, inspectionId: undefined, status: undefined, focus: undefined })}
        />

        <ViewTabs
          items={findingStatusTabs(pendingReviews.data?.length)}
          activeKey={(filters.status as string) || 'ALL'}
          onChange={onFilterTab}
        />
        <FindingBatchToolbar
          selectedCount={selectedFindings.length}
          canConfirm={canBatchConfirm}
          canVerify={canBatchVerify}
          onConfirm={() => setBatchAction('CONFIRM')}
          onVerify={() => setBatchAction('VERIFY')}
          onClear={() => setSelectedRowKeys([])}
        />

        {activeQuery.isError && !activeQuery.data ? (
          <ErrorState onRetry={() => void activeQuery.refetch()} />
        ) : (
          <FindingTable
            data={currentList}
            loading={isPendingReviewTab ? pendingReviews.isLoading : findings.isLoading}
            currentPage={isPendingReviewTab ? 0 : params.page}
            pageSize={isPendingReviewTab ? (pendingReviews.data?.length || 20) : params.size}
            totalItems={isPendingReviewTab ? pendingReviews.data?.length : findings.data?.totalItems}
            selectedRowKeys={selectedRowKeys}
            onSelectRowKeys={setSelectedRowKeys}
            onPageChange={(p, s, sort) => onTableChange({ page: p - 1, size: s, ...(sort ? { sort } : {}) })}
            onAction={onTriggerAction}
            onView={(f) => setSelectedFindingId(f.id)}
          />
        )}
      </Flex>

      <FindingActionModal
        open={actionState.open}
        action={actionState.action}
        finding={actionState.finding}
        onClose={() => setActionState({ open: false })}
      />

      <FindingBatchActionModal
        open={Boolean(batchAction)}
        actionType={batchAction}
        findings={selectedFindings}
        onClose={() => setBatchAction(undefined)}
        onSuccess={() => setSelectedRowKeys([])}
      />

      <FindingDetailModal
        open={Boolean(selectedFindingId)}
        findingId={selectedFindingId}
        onClose={() => setSelectedFindingId(undefined)}
      />
    </PageContainer>
  )
}
