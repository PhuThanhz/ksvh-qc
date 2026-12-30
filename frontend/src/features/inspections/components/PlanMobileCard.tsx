import { Tag } from 'antd'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { PlanActionButtons } from '@/features/inspections/components/PlanActionButtons'
import { PlanProgressCell } from '@/features/inspections/components/PlanProgressCell'
import { PlanRestaurantMatches } from '@/features/inspections/components/PlanRestaurantMatches'
import { PLAN_STAGE_META } from '@/features/inspections/constants/status'
import type { PlanResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

interface PlanMobileCardProps {
  plan: PlanResponse
  canCreate: boolean
  canApprove: boolean
  onView: (plan: PlanResponse) => void
  onEdit: (plan: PlanResponse) => void
  onSubmit: (plan: PlanResponse) => void
  onApprove: (plan: PlanResponse) => void
  onReject: (plan: PlanResponse) => void
  onDelete: (plan: PlanResponse) => void
  onOpenInspection?: (inspectionId: number) => void
}

export function PlanMobileCard({
  plan,
  canCreate,
  canApprove,
  onView,
  onEdit,
  onSubmit,
  onApprove,
  onReject,
  onDelete,
  onOpenInspection,
}: PlanMobileCardProps) {
  const isSurprise = plan.inspectionKind === 'SURPRISE'
  return (
    <MobileRecordCard
      code={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="code-tag--blue">{plan.planCode}</span>
          <Tag color={isSurprise ? 'orange' : 'blue'} style={{ margin: 0 }}>
            {isSurprise ? 'Đột xuất' : 'Định kỳ'}
          </Tag>
        </span>
      }
      status={<StatusBadge status={plan.stage} meta={PLAN_STAGE_META} />}
      title={plan.title}
      subtitle={plan.rejectionReason ? `Từ chối: ${plan.rejectionReason}` : undefined}
      onClick={() => onView(plan)}
      meta={[
        ...(plan.matchedRestaurants?.length > 0
          ? [{ label: 'Nhà hàng khớp tìm kiếm', value: <PlanRestaurantMatches plan={plan} onOpenInspection={onOpenInspection} />, fullWidth: true }]
          : []),
        { label: 'Hạn hoàn thành', value: formatDate(plan.endDate) },
        { label: 'Tiến độ', value: <PlanProgressCell plan={plan} /> },
        { label: 'Người tạo', value: plan.createdByName || '—' },
        { label: 'Người duyệt', value: plan.approvedByName || '—' },
      ]}
      actions={
        <PlanActionButtons
          plan={plan}
          canCreate={canCreate}
          canApprove={canApprove}
          onView={onView}
          onEdit={onEdit}
          onSubmit={onSubmit}
          onApprove={onApprove}
          onReject={onReject}
          onDelete={onDelete}
        />
      }
    />
  )
}
