import { CheckOutlined, CloseOutlined, DeleteOutlined, EditOutlined, EyeOutlined, SendOutlined } from '@ant-design/icons'
import { Button, Tooltip } from 'antd'
import { ActionButton } from '@/components/data-display/TableActions'
import { blockedAssignments } from '@/features/inspections/components/planReview.utils'
import type { PlanResponse } from '@/features/inspections/inspection.types'

interface Props {
  plan: PlanResponse
  canCreate: boolean
  canApprove: boolean
  onApprove: (plan: PlanResponse) => void
  onReject: (plan: PlanResponse) => void
  onView: (plan: PlanResponse) => void
  onEdit: (plan: PlanResponse) => void
  onSubmit: (plan: PlanResponse) => void
  onDelete: (plan: PlanResponse) => void
}

export function PlanActionButtons({
  plan: r,
  canCreate,
  canApprove,
  onApprove,
  onReject,
  onView,
  onEdit,
  onSubmit,
  onDelete,
}: Props) {
  const isDraftOrRejected = (r.status === 'DRAFT' || r.status === 'REJECTED') && canCreate

  // Hộp xác nhận khi duyệt đã nhắc lại số nhà hàng và cảnh báo; muốn xem kỹ từng nhà hàng thì mở chi tiết.
  const canReview = r.status === 'PENDING_APPROVAL' && canApprove
  const blocked = canReview && blockedAssignments(r).length > 0
  const viewLabel = 'Xem chi tiết kế hoạch'

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', width: 'max-content' }}>
      <ActionButton
        tone="view"
        icon={<EyeOutlined />}
        tooltip={viewLabel}
        ariaLabel={`${viewLabel} ${r.planCode}`}
        onClick={() => onView(r)}
      />

      {canReview && (
        <>
          <Tooltip title={blocked ? 'Có nhà hàng chưa duyệt được, mở chi tiết để xem' : undefined}>
            <Button type="primary" size="small" icon={<CheckOutlined />} disabled={blocked} className="plan-approve-btn"
              aria-label={`Phê duyệt kế hoạch ${r.planCode}`} onClick={() => onApprove(r)}>
              Duyệt
            </Button>
          </Tooltip>
          <ActionButton
            tone="delete"
            icon={<CloseOutlined />}
            tooltip="Từ chối"
            ariaLabel={`Từ chối kế hoạch ${r.planCode}`}
            onClick={() => onReject(r)}
          />
        </>
      )}

      {isDraftOrRejected && (
        <>
          <ActionButton
            tone="add"
            icon={<SendOutlined />}
            tooltip="Gửi duyệt"
            ariaLabel={`Gửi duyệt kế hoạch ${r.planCode}`}
            onClick={() => onSubmit(r)}
          />
          <ActionButton
            tone="edit"
            icon={<EditOutlined />}
            tooltip="Chỉnh sửa"
            ariaLabel={`Chỉnh sửa kế hoạch ${r.planCode}`}
            onClick={() => onEdit(r)}
          />
          <ActionButton
            tone="delete"
            icon={<DeleteOutlined />}
            tooltip="Xoá"
            ariaLabel={`Xoá kế hoạch ${r.planCode}`}
            onClick={() => onDelete(r)}
          />
        </>
      )}
    </div>
  )
}
