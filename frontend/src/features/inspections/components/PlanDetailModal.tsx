import { CalendarOutlined, CheckOutlined, CloseOutlined, SendOutlined } from '@ant-design/icons'
import { Button, Flex, Space, Spin } from 'antd'
import { useState } from 'react'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { DetailDrawer } from '@/components/feedback/detail'
import { ErrorState } from '@/components/feedback/ErrorState'
import { InspectionDetailModal } from '@/features/inspections/components/InspectionDetailModal'
import { PlanAssignmentSection } from '@/features/inspections/components/PlanAssignmentSection'
import { blockedAssignments } from '@/features/inspections/components/planReview.utils'
import { PlanOverview } from '@/features/inspections/components/PlanOverview'
import { PLAN_STAGE_META } from '@/features/inspections/constants/status'
import { usePlan } from '@/features/inspections/hooks/useInspectionData'
import type { PlanResponse } from '@/features/inspections/inspection.types'
import { PERMISSIONS, usePermission } from '@/permissions'
import { formatDate } from '@/utils/format-date'

interface Props {
  planId?: number
  open: boolean
  /** Mở từ tab Trễ hạn: chọn sẵn các nhà hàng trễ hạn. */
  startWithLate?: boolean
  onClose: () => void
  onSubmit: (plan: PlanResponse) => void
  onApprove: (plan: PlanResponse) => void
  onReject: (plan: PlanResponse) => void
}

/** Chi tiết kế hoạch, cũng là nơi duyệt: người duyệt thấy tóm tắt và cảnh báo trước khi bấm. */
export function PlanDetailModal({ planId, open, startWithLate, onClose, onSubmit, onApprove, onReject }: Props) {
  const { can } = usePermission()
  /** Phiếu đang mở chồng lên kế hoạch. */
  const [inspectionId, setInspectionId] = useState<number>()
  const planQuery = usePlan(open ? planId : undefined)
  const plan = planQuery.data
  const canSubmit = (plan?.status === 'DRAFT' || plan?.status === 'REJECTED') && can(PERMISSIONS.PLAN.CREATE)
  const canReview = plan?.status === 'PENDING_APPROVAL' && can(PERMISSIONS.PLAN.APPROVE)

  const blocked = !!plan && blockedAssignments(plan).length > 0
  // Đang chờ duyệt (kể cả gửi lại sau khi bị từ chối) thì chưa có ai duyệt vòng này.
  const reviewed = plan?.approvedByName && plan.approvedAt && plan.status !== 'PENDING_APPROVAL'
    ? ` · ${plan.approvedByName} ${plan.status === 'REJECTED' ? 'từ chối' : 'duyệt'} ngày ${formatDate(plan.approvedAt)}`
    : ''

  return (
    <>
      <DetailDrawer
        fit
        narrow
        footerNote={plan && `${plan.createdByName ?? '—'} lập ngày ${formatDate(plan.createdAt)}${reviewed}`}
        open={open}
        onClose={onClose}
        icon={<CalendarOutlined />}
        title={plan?.title ?? 'Chi tiết kế hoạch'}
        subtitle={plan && `${plan.planCode} · ${plan.inspectionKind === 'SURPRISE' ? 'Đột xuất' : 'Định kỳ'}`}
        headerExtra={plan && <StatusBadge status={plan.stage} meta={PLAN_STAGE_META} />}
        actions={
          plan && (canSubmit || canReview) && (
            <Space>
              {canSubmit && (
                <Button type="primary" disabled={blocked} icon={<SendOutlined />} onClick={() => onSubmit(plan)}>Gửi duyệt</Button>
              )}
              {canReview && (
                <>
                  <Button type="primary" disabled={blocked} icon={<CheckOutlined />} onClick={() => onApprove(plan)}>Phê duyệt</Button>
                  <Button danger icon={<CloseOutlined />} onClick={() => onReject(plan)}>Từ chối</Button>
                </>
              )}
            </Space>
          )
        }
      >
        {planQuery.isError && !plan ? (
          <ErrorState onRetry={() => void planQuery.refetch()} />
        ) : (
          <Spin spinning={planQuery.isLoading}>
            {/* Chừa sẵn chỗ khi đang tải để khung không nhảy chiều cao giữa lúc mở */}
            {!plan && <div style={{ minHeight: 260 }} />}
            {plan && (
              <Flex vertical gap={18}>
                <PlanOverview plan={plan} />
                <PlanAssignmentSection key={plan.id} plan={plan} startWithLate={startWithLate} onOpenInspection={can(PERMISSIONS.INSPECTION.READ_ALL) ? setInspectionId : undefined} />
              </Flex>
            )}
          </Spin>
        )}
      </DetailDrawer>
      <InspectionDetailModal open={open && inspectionId !== undefined} inspectionId={inspectionId} onClose={() => setInspectionId(undefined)} />
    </>
  )
}
