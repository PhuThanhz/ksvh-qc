import { RightOutlined } from '@ant-design/icons'
import {
  INSPECTION_KIND_LABEL,
  INSPECTION_MODE_LABEL,
  type InspectionKind,
  type InspectionMode,
  type InspectionResponse,
} from '@/features/inspections/inspection.types'

export interface ExecutionHeaderCardProps {
  inspection: InspectionResponse
  /** Số tiêu chí chưa chấm – > 0 thì hiện dòng chấm nhanh. */
  remainingCount: number
  onQuickPassRemaining: () => void
}

/** Thẻ đầu màn chấm: tên nhà hàng cỡ lớn, loại · hình thức, mẫu phiếu và dòng chấm nhanh. */
export function ExecutionHeaderCard({ inspection, remainingCount, onQuickPassRemaining }: ExecutionHeaderCardProps) {
  const kindLabel = INSPECTION_KIND_LABEL[inspection.inspectionType as InspectionKind] || inspection.inspectionType
  const modeLabel = INSPECTION_MODE_LABEL[inspection.inspectionMode as InspectionMode] || inspection.inspectionMode
  const meta = [kindLabel, modeLabel].filter(Boolean).join(' · ')
  const topics = inspection.topicNames ?? []
  const sub = [
    inspection.templateName ? `Mẫu: ${inspection.templateName}` : '',
    topics.length > 0 ? `Chuyên đề: ${topics.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="ios-card">
      <div className="ios-header">
        <div className="ios-header__title">{inspection.restaurantName}</div>
        {meta && <div className="ios-header__meta">{meta}</div>}
        {sub && <div className="ios-header__sub">{sub}</div>}
      </div>
      {inspection.status === 'IN_PROGRESS' && remainingCount > 0 && (
        <button type="button" className="ios-row-button" onClick={onQuickPassRemaining}>
          Đánh dấu {remainingCount} mục còn lại là Đạt
          <RightOutlined className="ios-row-button__chevron" />
        </button>
      )}
    </div>
  )
}
