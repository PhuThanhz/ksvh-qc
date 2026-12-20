import { CheckCircleOutlined } from '@ant-design/icons'
import {
  INSPECTION_KIND_LABEL,
  INSPECTION_MODE_LABEL,
  type InspectionKind,
  type InspectionMode,
  type InspectionResponse,
} from '@/features/inspections/inspection.types'
import { RestaurantLogo } from './RestaurantLogo'

export interface ExecutionHeaderCardProps {
  inspection: InspectionResponse
  /** Số tiêu chí chưa chấm – > 0 thì hiện dòng chấm nhanh. */
  remainingCount: number
  onQuickPassRemaining?: () => void
}

/** Thẻ đầu màn chấm: logo, nhà hàng, loại/hình thức, mẫu phiếu và nút chấm nhanh. */
export function ExecutionHeaderCard({ inspection, remainingCount, onQuickPassRemaining }: ExecutionHeaderCardProps) {
  const kindLabel = INSPECTION_KIND_LABEL[inspection.inspectionType as InspectionKind] || inspection.inspectionType
  const modeLabel = INSPECTION_MODE_LABEL[inspection.inspectionMode as InspectionMode] || inspection.inspectionMode
  const topics = inspection.topicNames?.length ? `Chuyên đề: ${inspection.topicNames.join(', ')}` : ''
  const criteriaLabel = [inspection.templateName, topics].filter(Boolean).join(' · ')

  return (
    <section className="ios-card">
      <div className="ios-place">
        <RestaurantLogo name={inspection.restaurantName} />
        <div className="ios-place__info">
          <h2 className="ios-place__title">{inspection.restaurantName}</h2>
          <p className="ios-place__meta">{kindLabel} · {modeLabel}</p>
          {criteriaLabel && <p className="ios-place__meta">{criteriaLabel}</p>}
        </div>
      </div>

      {onQuickPassRemaining && remainingCount > 0 && (
        <button type="button" onClick={onQuickPassRemaining} className="ios-row-button">
          <CheckCircleOutlined aria-hidden="true" />
          <span>Chấm nhanh {remainingCount} mục còn lại là Đạt</span>
        </button>
      )}
    </section>
  )
}
