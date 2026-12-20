import { DeleteOutlined, EditOutlined, EyeOutlined, SendOutlined } from '@ant-design/icons'
import { ActionButton } from '@/components/data-display/TableActions'
import type { PlanResponse } from '@/features/inspections/inspection.types'

interface Props {
  plan: PlanResponse
  canCreate: boolean
  canApprove: boolean
  onView: (plan: PlanResponse) => void
  onEdit: (plan: PlanResponse) => void
  onSubmit: (plan: PlanResponse) => void
  onDelete: (plan: PlanResponse) => void
}

export function PlanActionButtons({
  plan: r,
  canCreate,
  canApprove,
  onView,
  onEdit,
  onSubmit,
  onDelete,
}: Props) {
  const isDraftOrRejected = (r.status === 'DRAFT' || r.status === 'REJECTED') && canCreate

  // Duyệt / từ chối nằm trong màn chi tiết để người duyệt thấy nội dung và cảnh báo trước
  const viewLabel = r.status === 'PENDING_APPROVAL' && canApprove ? 'Xem để duyệt kế hoạch' : 'Xem chi tiết kế hoạch'

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', width: 'max-content' }}>
      <ActionButton
        tone="view"
        icon={<EyeOutlined />}
        tooltip={viewLabel}
        ariaLabel={`${viewLabel} ${r.planCode}`}
        onClick={() => onView(r)}
      />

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
