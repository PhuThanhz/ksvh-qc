import { CloseCircleOutlined } from '@ant-design/icons'
import { Tag } from 'antd'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { ActionButton, TableActions } from '@/components/data-display/TableActions'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import {
  INSPECTION_KIND_LABEL,
  INSPECTION_MODE_LABEL,
  type InspectionResponse,
} from '@/features/inspections/inspection.types'
import { getComplianceGrade } from '@/features/inspections/utils/inspection-metrics'
import { formatDate } from '@/utils/format-date'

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
  const grade = r.complianceScore != null ? getComplianceGrade(r.complianceScore, r.maxRiskLevel) : null
  return (
    <MobileRecordCard
      code={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <span className="code-tag--blue">{r.code}</span>
          <Tag color={r.inspectionType === 'SURPRISE' ? 'orange' : 'blue'} style={{ margin: 0 }}>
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
        { label: 'Ngày tạo', value: formatDate(r.createdAt) },
        {
          label: 'Tiến độ',
          value:
            r.passedCriteria + r.failedCriteria === 0 ? (
              'Chưa chấm'
            ) : (
              <span>
                {r.passedCriteria}/{r.totalCriteria} đạt
                {r.failedCriteria > 0 && <span style={{ color: 'var(--app-danger)' }}> · {r.failedCriteria} vi phạm</span>}
              </span>
            ),
        },
        {
          label: 'Tuân thủ / Rủi ro',
          value:
            r.complianceScore != null && grade ? (
              <span>
                <strong>{r.complianceScore.toLocaleString('vi-VN')}%</strong> ({grade.label})
              </span>
            ) : r.totalRiskScore > 0 ? (
              `${r.totalRiskScore} điểm`
            ) : (
              '—'
            ),
        },
      ]}
      actions={
        <TableActions
          recordName={r.code}
          onView={() => onView(r)}
          viewLabel="Xem chi tiết biên bản kiểm tra"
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
