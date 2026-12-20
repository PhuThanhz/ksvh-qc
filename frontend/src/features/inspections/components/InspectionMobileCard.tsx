import { CloseCircleOutlined } from '@ant-design/icons'
import { Tag } from 'antd'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { ActionButton, TableActions } from '@/components/data-display/TableActions'
import { InspectionDateCell, InspectionGradeCell, InspectionResultCell } from '@/features/inspections/components/InspectionCells'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import {
  INSPECTION_KIND_COLOR,
  INSPECTION_KIND_LABEL,
  INSPECTION_MODE_LABEL,
  type InspectionResponse,
} from '@/features/inspections/inspection.types'

interface InspectionMobileCardProps {
  inspection: InspectionResponse
  canCancel: boolean
  onView: (ins: InspectionResponse) => void
  onCancel: (ins: InspectionResponse) => void
}

export function InspectionMobileCard({
  inspection: r,
  canCancel,
  onView,
  onCancel,
}: InspectionMobileCardProps) {
  return (
    <MobileRecordCard
      code={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="code-tag--blue">{r.code}</span>
          <Tag color={INSPECTION_KIND_COLOR[r.inspectionType]} style={{ margin: 0 }}>
            {INSPECTION_KIND_LABEL[r.inspectionType]}
          </Tag>
        </span>
      }
      status={<StatusBadge status={r.status} meta={INSPECTION_STATUS_META} />}
      title={r.restaurantName || '—'}
      subtitle={`${r.templateName ?? 'Theo chuyên đề'} · ${INSPECTION_MODE_LABEL[r.inspectionMode]}`}
      onClick={() => onView(r)}
      meta={[
        { label: 'Chuyên viên', value: r.inspectorName || '—' },
        { label: r.submittedAt ? 'Đã nộp' : 'Thời hạn', value: <InspectionDateCell inspection={r} /> },
        { label: 'Điểm', value: <InspectionResultCell inspection={r} /> },
        { label: 'Hạng', value: <InspectionGradeCell inspection={r} /> },
      ]}
      actions={
        <TableActions
          recordName={r.code}
          onView={() => onView(r)}
          viewLabel="Xem phiếu kiểm tra"
          extra={
            (r.status === 'ASSIGNED' || r.status === 'IN_PROGRESS') && canCancel ? (
              <ActionButton
                tone="delete"
                icon={<CloseCircleOutlined />}
                tooltip="Huỷ đợt kiểm tra"
                ariaLabel={`Huỷ đợt kiểm tra ${r.code}`}
                onClick={() => onCancel(r)}
              />
            ) : null
          }
        />
      }
    />
  )
}
