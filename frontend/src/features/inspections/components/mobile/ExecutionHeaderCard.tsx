import {
  INSPECTION_KIND_LABEL,
  INSPECTION_MODE_LABEL,
  type InspectionKind,
  type InspectionMode,
  type InspectionResponse,
} from '@/features/inspections/inspection.types'

export interface ExecutionHeaderCardProps {
  inspection: InspectionResponse
  /** Số tiêu chí chưa chấm – > 0 thì hiện nút chấm nhanh. */
  remainingCount: number
  onQuickPassRemaining: () => void
}

/** Thẻ đầu màn chấm: nhà hàng, loại/hình thức, mẫu phiếu và nút chấm nhanh. */
export function ExecutionHeaderCard({ inspection, remainingCount, onQuickPassRemaining }: ExecutionHeaderCardProps) {
  const kindLabel = INSPECTION_KIND_LABEL[inspection.inspectionType as InspectionKind] || inspection.inspectionType
  const modeLabel = INSPECTION_MODE_LABEL[inspection.inspectionMode as InspectionMode] || inspection.inspectionMode
  const chips = [kindLabel, modeLabel].filter(Boolean)

  return (
    <div
      style={{
        marginBottom: 12,
        padding: 14,
        borderRadius: 'var(--radius-lg)',
        background: 'var(--app-surface)',
        border: '1px solid var(--app-border)',
        boxShadow: '0 1px 3px rgba(15, 23, 42, 0.06)',
      }}
    >
      <div style={{ fontWeight: 700, fontSize: 16, color: 'var(--app-text)' }}>{inspection.restaurantName}</div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
        {chips.map((c) => (
          <span
            key={c}
            style={{
              padding: '2px 10px',
              borderRadius: 'var(--radius-full)',
              fontSize: 12,
              fontWeight: 600,
              color: 'var(--app-info)',
              background: 'var(--app-info-bg)',
            }}
          >
            {c}
          </span>
        ))}
      </div>
      {(inspection.templateName || (inspection.topicNames && inspection.topicNames.length > 0)) && (
        <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 8 }}>
          {inspection.templateName ? `Mẫu: ${inspection.templateName}` : ''}
          {inspection.topicNames && inspection.topicNames.length > 0
            ? `${inspection.templateName ? ' · ' : ''}Chuyên đề: ${inspection.topicNames.join(', ')}`
            : ''}
        </div>
      )}
      {inspection.status === 'IN_PROGRESS' && remainingCount > 0 && (
        <button
          type="button"
          onClick={onQuickPassRemaining}
          style={{
            marginTop: 12,
            width: '100%',
            height: 36,
            borderRadius: 'var(--radius-full)',
            border: '1px solid var(--app-success-border)',
            background: 'var(--app-success-bg)',
            color: 'var(--app-success)',
            fontSize: 13,
            fontWeight: 600,
            fontFamily: 'inherit',
          }}
        >
          ✓ Chấm nhanh {remainingCount} mục còn lại là Đạt
        </button>
      )}
    </div>
  )
}
