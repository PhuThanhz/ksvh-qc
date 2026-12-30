import { Tag } from 'antd'
import { INSPECTION_MODE_LABEL, LOCATION_STATUS_META, type InspectionResponse } from '@/features/inspections/inspection.types'
import { formatInspectionDuration } from '@/features/inspections/utils/inspection-metrics'
import { formatDate, formatDateTime } from '@/utils/format-date'

/** Tab Thông tin của biên bản: thời gian, vị trí khi bắt đầu, ghi chú. Nhà hàng, chuyên viên, mẫu phiếu đã ở khối đầu trang. */
export function InspectionOverviewPanel({ ins }: { ins: InspectionResponse }) {
  const location = ins.locationStatus && LOCATION_STATUS_META[ins.locationStatus]
  const rows = [
    { label: 'Hình thức', value: INSPECTION_MODE_LABEL[ins.inspectionMode] },
    { label: 'Hạn chấm', value: ins.dueDate ? formatDate(ins.dueDate) : 'Không có hạn' },
    { label: 'Bắt đầu', value: ins.checkinAt && formatDateTime(ins.checkinAt) },
    { label: 'Nộp biên bản', value: ins.submittedAt && formatDateTime(ins.submittedAt) },
    { label: 'Thời lượng', value: ins.checkinAt && ins.submittedAt && formatInspectionDuration(ins.checkinAt, ins.submittedAt) },
    {
      label: 'Vị trí khi bắt đầu',
      value: location && (
        <>
          <Tag color={location.color} style={{ margin: 0 }}>{location.label}</Tag>
          {ins.checkinDistanceM != null && ` cách nhà hàng ${Math.round(ins.checkinDistanceM)} m`}
        </>
      ),
    },
    { label: 'Cơ sở xác nhận đã xem', value: ins.acknowledgedAt && formatDateTime(ins.acknowledgedAt) },
    { label: 'Ghi chú', value: ins.notes },
  ].filter((r) => r.value)
  return (
    <dl className="info-rows">
      {rows.map((r) => (
        <div key={r.label}>
          <dt>{r.label}</dt>
          <dd>{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}
