import { CheckCircleOutlined } from '@ant-design/icons'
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
  onQuickPassRemaining?: () => void
}

interface BrandLogo {
  pattern: RegExp
  src: string
  fullBleed?: boolean
}

const BRAND_LOGOS: readonly BrandLogo[] = [
  { pattern: /chiyoda/i, src: '/brands/chiyoda-sushi.png' },
  { pattern: /marukame/i, src: '/brands/marukame-udon.jpg', fullBleed: true },
]

function resolveBrandLogo(name?: string): BrandLogo | null {
  if (!name) return null
  return BRAND_LOGOS.find((b) => b.pattern.test(name)) ?? null
}

function getBrandMonogram(name?: string): string {
  if (!name) return 'QC'
  const words = name.trim().split(/\s+/).filter(Boolean)
  if (words.length >= 2) {
    return `${words[0]?.[0] ?? ''}${words[1]?.[0] ?? ''}`.toUpperCase()
  }
  return name.slice(0, 2).toUpperCase()
}

/** Thẻ đầu màn chấm: logo, nhà hàng, loại/hình thức, mẫu phiếu và nút chấm nhanh. */
export function ExecutionHeaderCard({ inspection, remainingCount, onQuickPassRemaining }: ExecutionHeaderCardProps) {
  const kindLabel = INSPECTION_KIND_LABEL[inspection.inspectionType as InspectionKind] || inspection.inspectionType
  const modeLabel = INSPECTION_MODE_LABEL[inspection.inspectionMode as InspectionMode] || inspection.inspectionMode
  const brandLogo = resolveBrandLogo(inspection.restaurantName)
  const topics = inspection.topicNames?.length ? `Chuyên đề: ${inspection.topicNames.join(', ')}` : ''
  const criteriaLabel = [inspection.templateName, topics].filter(Boolean).join(' · ')

  return (
    <section className="ios-card">
      <div className="ios-place">
        <div
          className={[
            'ios-place__logo',
            brandLogo ? 'ios-place__logo--image' : '',
            brandLogo?.fullBleed ? 'ios-place__logo--bleed' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
        >
          {brandLogo ? <img src={brandLogo.src} alt="" /> : getBrandMonogram(inspection.restaurantName)}
        </div>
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
