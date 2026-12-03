import { Tag } from 'antd'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { PlanActionButtons } from '@/features/inspections/components/PlanActionButtons'
import { PLAN_STATUS_META } from '@/features/inspections/constants/status'
import type { PlanResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

interface PlanMobileCardProps {
  plan: PlanResponse
  canCreate: boolean
  canApprove: boolean
  onView?: (plan: PlanResponse) => void
  onEdit: (plan: PlanResponse) => void
  onSubmit: (plan: PlanResponse) => void
  onApprove: (plan: PlanResponse) => void
  onReject: (plan: PlanResponse) => void
  onDelete: (plan: PlanResponse) => void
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
      status={<StatusBadge status={plan.status} meta={PLAN_STATUS_META} />}
      title={plan.title}
      subtitle={plan.rejectionReason ? `Từ chối: ${plan.rejectionReason}` : undefined}
      onClick={onView ? () => onView(plan) : undefined}
      meta={[
        { label: 'Hạn hoàn thành', value: formatDate(plan.endDate) },
        { label: 'Số cơ sở', value: `${plan.assignmentCount ?? 0} cơ sở` },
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
