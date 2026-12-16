import {
  CalendarOutlined,
  CheckCircleOutlined,
  EnvironmentOutlined,
  FileTextOutlined,
  ThunderboltOutlined,
  WifiOutlined,
} from '@ant-design/icons'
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

/** Thẻ đầu màn chấm kiểu Apple Place Card: monogram thương hiệu kính mờ, loại/hình thức, mẫu phiếu và nút chấm nhanh. */
export function ExecutionHeaderCard({
  inspection,
  remainingCount,
  onQuickPassRemaining,
}: ExecutionHeaderCardProps) {
  const kind = inspection.inspectionType as InspectionKind
  const mode = inspection.inspectionMode as InspectionMode
  const kindLabel = INSPECTION_KIND_LABEL[kind] || inspection.inspectionType
  const modeLabel = INSPECTION_MODE_LABEL[mode] || inspection.inspectionMode
  const isRemote = mode === 'REMOTE'
  const isSurprise = kind === 'SURPRISE'
  const brandLogo = resolveBrandLogo(inspection.restaurantName)

  return (
    <div className="qc-exec-hero">
      <div className="qc-exec-hero__top">
        <div
          className={[
            'qc-exec-hero__badge',
            brandLogo ? 'qc-exec-hero__badge--logo' : '',
            brandLogo?.fullBleed ? 'qc-exec-hero__badge--bleed' : '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-hidden="true"
        >
          {brandLogo ? (
            <img src={brandLogo.src} alt="" className="qc-exec-hero__logo-img" />
          ) : (
            getBrandMonogram(inspection.restaurantName)
          )}
        </div>
        <div className="qc-exec-hero__info">
          <div className="qc-exec-hero__eyebrow">CƠ SỞ KIỂM TRA</div>
          <div className="qc-exec-hero__title">{inspection.restaurantName}</div>
          <div className="qc-exec-hero__pills">
            <span
              className={
                isSurprise
                  ? 'qc-exec-hero__pill qc-exec-hero__pill--warn'
                  : 'qc-exec-hero__pill qc-exec-hero__pill--blue'
              }
            >
              {isSurprise ? <ThunderboltOutlined /> : <CalendarOutlined />}
              <span>{kindLabel}</span>
            </span>
            <span className="qc-exec-hero__pill qc-exec-hero__pill--neutral">
              {isRemote ? <WifiOutlined /> : <EnvironmentOutlined />}
              <span>{modeLabel}</span>
            </span>
          </div>
        </div>
      </div>

      {(inspection.templateName || (inspection.topicNames && inspection.topicNames.length > 0)) && (
        <div className="qc-exec-hero__meta">
          <span className="qc-exec-hero__meta-badge" aria-hidden="true">
            <FileTextOutlined />
          </span>
          <div className="qc-exec-hero__meta-body">
            <div className="qc-exec-hero__meta-label">Bộ tiêu chí áp dụng</div>
            <div className="qc-exec-hero__meta-text">
              {inspection.templateName ? inspection.templateName : ''}
              {inspection.topicNames && inspection.topicNames.length > 0
                ? `${inspection.templateName ? ' · ' : ''}Chuyên đề: ${inspection.topicNames.join(', ')}`
                : ''}
            </div>
          </div>
        </div>
      )}

      {inspection.status === 'IN_PROGRESS' && remainingCount > 0 && (
        <button
          type="button"
          onClick={onQuickPassRemaining}
          className="qc-exec-hero__quick-btn"
        >
          <CheckCircleOutlined />
          <span>Chấm nhanh {remainingCount} mục còn lại là Đạt</span>
        </button>
      )}
    </div>
  )
}
