import { DownloadOutlined, ThunderboltOutlined } from '@ant-design/icons'
import { ErrorState } from '@/components/feedback/ErrorState'
import { Button, Flex, Space } from 'antd'
import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { CountBadge } from '@/components/data-display/CountBadge'
import { PageContainer } from '@/components/layout/PageContainer'
import { ViewTabs } from '@/components/layout/ViewTabs'
import { CancelInspectionModal } from '@/features/inspections/components/CancelInspectionModal'
import { InspectionDetailModal } from '@/features/inspections/components/InspectionDetailModal'
import { InspectionFormModal } from '@/features/inspections/components/InspectionFormModal'
import { InspectionListFilterBar, type InspectionFilterValues } from '@/features/inspections/components/InspectionListFilterBar'
import { InspectionTable } from '@/features/inspections/components/InspectionTable'
import { SurpriseSuggestionsModal } from '@/features/inspections/components/SurpriseSuggestionsModal'
import { useInspectionCounts, useInspectionMutations, useInspections } from '@/features/inspections/hooks/useInspectionData'
import { useSurpriseSuggestions } from '@/features/inspections/hooks/useVerificationAndSurprise'
import {
  type InspectionCreateRequest,
  type InspectionStatus,
  type SurpriseInspectionSuggestion,
} from '@/features/inspections/inspection.types'
import { inspectionsApi } from '@/features/inspections/api/inspection.api'
import { exportInspectionsToCsv } from '@/features/inspections/utils/inspection-export'
import { useLinkedDetail } from '@/hooks/useLinkedDetail'
import { useListParams } from '@/hooks/useListParams'
import { fetchAllPages } from '@/utils/fetch-all-pages'
import { useNotify } from '@/hooks/useNotify'
import { PERMISSIONS, ProtectedAction } from '@/permissions'
import { INSPECTION_STATUS_META, inspectionTabs } from '@/features/inspections/constants/status'

interface Filters extends InspectionFilterValues, Record<string, unknown> {
  status?: InspectionStatus
  late?: boolean
}

export function InspectionListPage() {
  const [searchParams] = useSearchParams()
  // Bộ lọc mở sẵn từ link ở Tổng quan và thông báo; chỉ đọc lúc vào trang
  const [initialFilters] = useState<Filters>(() => {
    const status = searchParams.get('status') as InspectionStatus | null
    return {
      status: status && status in INSPECTION_STATUS_META ? status : undefined,
      late: searchParams.get('late') === 'true' || undefined,
      restaurantId: Number(searchParams.get('restaurantId')) || undefined,
    }
  })
  const { params, filters, setFilters, onTableChange } = useListParams<Filters>(initialFilters)
  const inspections = useInspections(params)
  const counts = useInspectionCounts()
  const suggestions = useSurpriseSuggestions()
  const { cancel } = useInspectionMutations()
  const notify = useNotify()

  const [createModal, setCreateModal] = useState(false)
  const [surpriseModal, setSurpriseModal] = useState(false)
  const [prefilledCreate, setPrefilledCreate] = useState<Partial<InspectionCreateRequest> | undefined>()
  const [viewingId, setViewingId] = useLinkedDetail('inspection')
  const [exporting, setExporting] = useState(false)
  const [cancelDialog, setCancelDialog] = useState<{ open: boolean; id?: number; reason: string }>({
    open: false,
    reason: '',
  })

  const onConfirmCancel = async () => {
    if (!cancelDialog.id) return
    if (!cancelDialog.reason.trim()) {
      notify.error('Vui lòng nhập lý do huỷ đợt kiểm tra')
      return
    }
    try {
      await cancel.mutateAsync({ id: cancelDialog.id, body: { reason: cancelDialog.reason.trim() } })
      notify.success('Đã huỷ đợt kiểm tra')
      setCancelDialog({ open: false, reason: '' })
    } catch (err: unknown) {
      notify.error((err as { message?: string })?.message ?? 'Không thể huỷ đợt kiểm tra')
    }
  }

  const onExport = async () => {
    setExporting(true)
    try {
      const { page: _page, size: _size, ...query } = params
      const list = await fetchAllPages((page) => inspectionsApi.list({ ...query, ...page }))
      exportInspectionsToCsv(list)
      notify.success(`Đã xuất ${list.length} phiếu kiểm tra`)
    } catch {
      notify.error('Không thể xuất danh sách phiếu kiểm tra')
    } finally {
      setExporting(false)
    }
  }

  const activeTab = filters.late ? 'LATE' : (filters.status ?? 'ALL')
  const onTab = (key: string) =>
    setFilters({ late: key === 'LATE' || undefined, status: key === 'ALL' || key === 'LATE' ? undefined : (key as InspectionStatus) })

  return (
    <PageContainer
      title="Phiếu kiểm tra nhà hàng"
      headerExtra={
        <Space size={8}>
          <Button className="btn-tint-excel" icon={<DownloadOutlined />} loading={exporting} onClick={() => void onExport()} disabled={!inspections.data?.totalItems}>
            Xuất CSV
          </Button>
          <ProtectedAction access={PERMISSIONS.PLAN.CREATE}>
            <CountBadge count={suggestions.data?.length}>
              <Button className="btn-tint-surprise" icon={<ThunderboltOutlined />} onClick={() => setSurpriseModal(true)}>
                Cơ sở rủi ro cao
              </Button>
            </CountBadge>
          </ProtectedAction>
        </Space>
      }
      extra={
        <ProtectedAction access={PERMISSIONS.PLAN.CREATE}>
          <Button
            type="primary"
            onClick={() => {
              setPrefilledCreate(undefined)
              setCreateModal(true)
            }}
          >
            Tạo phiếu kiểm tra
          </Button>
        </ProtectedAction>
      }
    >
      <Flex vertical gap={16}>
        <InspectionListFilterBar values={filters} onChange={setFilters} />
        <ViewTabs items={inspectionTabs(counts.data)} activeKey={activeTab} onChange={onTab} />
        {inspections.isError && !inspections.data ? (
          <ErrorState onRetry={() => void inspections.refetch()} />
        ) : (
          <InspectionTable
            data={inspections.data?.items}
            loading={inspections.isLoading}
            currentPage={params.page}
            pageSize={params.size}
            totalItems={inspections.data?.totalItems}
            onPageChange={(p, s, sort) => onTableChange({ page: p - 1, size: s, ...(sort ? { sort } : {}) })}
            onView={(ins) => setViewingId(ins.id)}
            onCancel={(ins) => setCancelDialog({ open: true, id: ins.id, reason: '' })}
          />
        )}
      </Flex>

      <InspectionFormModal
        open={createModal}
        initialValues={prefilledCreate}
        onClose={() => { setCreateModal(false); setPrefilledCreate(undefined); inspections.refetch() }}
      />

      <SurpriseSuggestionsModal
        open={surpriseModal}
        onClose={() => setSurpriseModal(false)}
        onCreateSurprise={(suggestion: SurpriseInspectionSuggestion) => {
          setPrefilledCreate({
            inspectionType: 'SURPRISE',
            restaurantId: suggestion.restaurantId,
            topicGroupIds: suggestion.suggestedTopicGroupIds,
            notes: `Kiểm tra đột xuất theo đề xuất: ${suggestion.primaryReason}`,
          })
          setCreateModal(true)
        }}
      />

      <InspectionDetailModal
        open={viewingId !== undefined}
        inspectionId={viewingId}
        onClose={() => setViewingId(undefined)}
      />

      <CancelInspectionModal
        open={cancelDialog.open}
        reason={cancelDialog.reason}
        loading={cancel.isPending}
        onChangeReason={(val) => setCancelDialog((prev) => ({ ...prev, reason: val }))}
        onConfirm={onConfirmCancel}
        onCancel={() => setCancelDialog({ open: false, reason: '' })}
      />
    </PageContainer>
  )
}
