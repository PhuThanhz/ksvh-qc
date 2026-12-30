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
}

/** Thẻ đầu phiếu trước khi chấm: logo, nhà hàng, loại/hình thức và mẫu phiếu. */
export function ExecutionHeaderCard({ inspection }: ExecutionHeaderCardProps) {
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
    </section>
  )
}
