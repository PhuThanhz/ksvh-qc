import { Button, DatePicker, Flex, Form, Input } from 'antd'
import { ErrorState } from '@/components/feedback/ErrorState'
import dayjs from 'dayjs'
import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router'
import { AdvancedFilter } from '@/components/data-entry/AdvancedFilter'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { SheetModal } from '@/components/feedback/SheetModal'
import { PageContainer } from '@/components/layout/PageContainer'
import { ViewTabs } from '@/components/layout/ViewTabs'
import { InspectionDetailModal } from '@/features/inspections/components/InspectionDetailModal'
import { PlanDetailModal } from '@/features/inspections/components/PlanDetailModal'
import { PlanFormModal } from '@/features/inspections/components/PlanFormModal'
import { PlanTable } from '@/features/inspections/components/PlanTable'
import { planWarnings } from '@/features/inspections/components/planReview.utils'
import { planViewTabs } from '@/features/inspections/constants/status'
import { usePlanActions, usePlans, usePlanViewCounts } from '@/features/inspections/hooks/useInspectionData'
import type { PlanResponse, PlanView } from '@/features/inspections/inspection.types'
import { useConfirm } from '@/hooks/useConfirm'
import { useLinkedDetail } from '@/hooks/useLinkedDetail'
import { useListParams } from '@/hooks/useListParams'
import { useNotify } from '@/hooks/useNotify'
import { PERMISSIONS, ProtectedAction, usePermission } from '@/permissions'

interface Filters extends Record<string, unknown> {
  keyword?: string
  view?: PlanView
  month?: string
}

const VIEWS: readonly string[] = ['PENDING', 'RUNNING', 'LATE', 'DONE', 'DRAFT'] satisfies PlanView[]

export function PlanListPage() {
  const [searchParams] = useSearchParams()
  // Tab mở sẵn từ link ở Tổng quan (?view=PENDING); chỉ đọc lúc vào trang
  const [initialFilters] = useState<Filters>(() => {
    const view = searchParams.get('view') ?? ''
    return VIEWS.includes(view) ? { view: view as PlanView } : {}
  })
  const { params, filters, setFilter, setFilters, onTableChange } = useListParams<Filters>(initialFilters)
  const plans = usePlans(params)
  const counts = usePlanViewCounts()
  const { submit, approve, reject, remove } = usePlanActions()
  const confirm = useConfirm()
  const notify = useNotify()

  const [modal, setModal] = useState<{ open: boolean; plan?: PlanResponse }>({ open: false })
  const [viewingId, setViewingId] = useLinkedDetail('plan')
  const [inspectionId, setInspectionId] = useState<number>()
  const { can } = usePermission()
  const [rejectDialog, setRejectDialog] = useState<{ open: boolean; plan?: PlanResponse; reason: string }>({
    open: false,
    reason: '',
  })

  const onSearch = useCallback((kw: string) => setFilter('keyword', kw || undefined), [setFilter])

  const onSubmitPlan = useCallback(
    async (p: PlanResponse) => {
      const ok = await confirm({
        title: 'Gửi phê duyệt kế hoạch',
        content: [`Gửi kế hoạch "${p.title}" (${p.assignmentCount} nhà hàng) lên cấp trên phê duyệt?`, ...planWarnings(p)].join(' '),
        okText: 'Gửi duyệt',
      })
      if (!ok) return
      try {
        await submit.mutateAsync(p.id)
        notify.success('Đã gửi kế hoạch phê duyệt')
      } catch (err: unknown) {
        notify.error((err as { message?: string })?.message ?? 'Không thể gửi duyệt')
      }
    },
    [confirm, notify, submit],
  )

  const onApprovePlan = useCallback(
    async (p: PlanResponse) => {
      const ok = await confirm({
        title: 'Phê duyệt kế hoạch',
        content: [`Duyệt "${p.title}" và tạo phiếu cho ${p.assignmentCount} nhà hàng?`, ...planWarnings(p)].join(' '),
        okText: 'Phê duyệt',
      })
      if (!ok) return
      try {
        await approve.mutateAsync(p.id)
        notify.success(`Đã duyệt kế hoạch và tạo phiếu cho ${p.assignmentCount} nhà hàng`)
      } catch (err: unknown) {
        notify.error((err as { message?: string })?.message ?? 'Không thể phê duyệt')
      }
    },
    [confirm, notify, approve],
  )

  const openReject = (plan: PlanResponse) => setRejectDialog({ open: true, plan, reason: '' })

  const onConfirmReject = async () => {
    if (!rejectDialog.plan) return
    if (!rejectDialog.reason.trim()) {
      notify.error('Vui lòng nhập lý do từ chối')
      return
    }
    try {
      await reject.mutateAsync({ id: rejectDialog.plan.id, body: { reason: rejectDialog.reason.trim() } })
      notify.success('Đã từ chối kế hoạch')
      setRejectDialog({ open: false, reason: '' })
    } catch (err: unknown) {
      notify.error((err as { message?: string })?.message ?? 'Không thể từ chối kế hoạch')
    }
  }

  const onDeletePlan = useCallback(
    async (p: PlanResponse) => {
      const ok = await confirm({
        title: 'Xoá kế hoạch kiểm tra',
        content: `Xoá kế hoạch "${p.title}" (${p.planCode})? Hành động này không thể hoàn tác.`,
        okText: 'Xoá',
        danger: true,
      })
      if (!ok) return
      try {
        await remove.mutateAsync(p.id)
        notify.success('Đã xoá kế hoạch')
      } catch (err: unknown) {
        notify.error((err as { message?: string })?.message ?? 'Không thể xoá')
      }
    },
    [confirm, notify, remove],
  )

  return (
    <PageContainer
      title="Kế hoạch kiểm soát vận hành"
      extra={
        <ProtectedAction access={PERMISSIONS.PLAN.CREATE}>
          <Button type="primary" onClick={() => setModal({ open: true })}>
            Thêm kế hoạch
          </Button>
        </ProtectedAction>
      }
    >
      <Flex vertical gap={16}>
        <AdvancedFilter
          search={{
            placeholder: 'Tìm theo tên nhà hàng, mã hoặc tiêu đề kế hoạch...',
            value: filters.keyword,
            onSearch,
          }}
          activeCount={[filters.keyword, filters.month].filter(Boolean).length}
          onReset={() => setFilters({ keyword: undefined, month: undefined })}
        >
          <DatePicker
            picker="month"
            placeholder="Tháng"
            format="MM/YYYY"
            value={filters.month ? dayjs(filters.month) : null}
            onChange={(d) => setFilter('month', d?.startOf('month').format('YYYY-MM-DD'))}
            style={{ width: 160 }}
          />
        </AdvancedFilter>

        <ViewTabs
          items={planViewTabs(counts.data)}
          activeKey={filters.view ?? 'ALL'}
          onChange={(key) => setFilter('view', key === 'ALL' ? undefined : (key as PlanView))}
        />

        {plans.isError && !plans.data ? (
          <ErrorState onRetry={() => void plans.refetch()} />
        ) : (
          <PlanTable
            data={plans.data?.items}
            loading={plans.isLoading}
            currentPage={params.page}
            pageSize={params.size}
            totalItems={plans.data?.totalItems}
            onPageChange={(p, s, sort) => onTableChange({ page: p - 1, size: s, ...(sort ? { sort } : {}) })}
            onView={(plan) => setViewingId(plan.id)}
            onEdit={(plan) => setModal({ open: true, plan })}
            onSubmit={onSubmitPlan}
            onApprove={onApprovePlan}
            onReject={openReject}
            onDelete={onDeletePlan}
            onOpenInspection={can(PERMISSIONS.INSPECTION.READ_ALL) ? setInspectionId : undefined}
          />
        )}
      </Flex>

      <PlanFormModal
        open={modal.open}
        plan={modal.plan}
        onClose={() => setModal({ open: false })}
      />

      <PlanDetailModal
        open={Boolean(viewingId)}
        planId={viewingId}
        startWithLate={filters.view === 'LATE'}
        onClose={() => setViewingId(undefined)}
        onSubmit={onSubmitPlan}
        onApprove={onApprovePlan}
        onReject={openReject}
      />

      <InspectionDetailModal open={inspectionId !== undefined} inspectionId={inspectionId} onClose={() => setInspectionId(undefined)} />

      <SheetModal
        open={rejectDialog.open}
        title={`Từ chối kế hoạch ${rejectDialog.plan?.planCode ?? ''}`}
        width={480}
        okText="Từ chối"
        okButtonProps={{ danger: true }}
        confirmLoading={reject.isPending}
        onOk={onConfirmReject}
        onCancel={() => setRejectDialog({ open: false, reason: '' })}
      >
        <SheetForm stacked>
          <FormSection>
            <Form.Item label="Lý do từ chối" required>
              <Input.TextArea
                autoSize={{ minRows: 3, maxRows: 8 }}
                value={rejectDialog.reason}
                onChange={(e) => setRejectDialog((prev) => ({ ...prev, reason: e.target.value }))}
                placeholder="Nhập lý do"
              />
            </Form.Item>
          </FormSection>
        </SheetForm>
      </SheetModal>
    </PageContainer>
  )
}
