import type { ItemResult } from '@/features/inspections/inspection.types'

type RatedResult = Exclude<ItemResult, 'UNRATED'>

const OPTIONS: { value: RatedResult; label: string; color: string; tint: string }[] = [
  { value: 'PASS', label: 'Đạt', color: 'var(--app-success)', tint: 'var(--app-success-bg)' },
  { value: 'FAIL', label: 'Không đạt', color: 'var(--app-danger)', tint: 'var(--app-danger-bg)' },
  { value: 'NA', label: 'N/A', color: 'var(--app-text-secondary)', tint: 'var(--app-surface-muted)' },
]

interface Props {
  value: ItemResult
  disabled?: boolean
  onChange: (value: RatedResult) => void
}

/** Nút chấm Đạt / Không đạt / N/A dạng segmented, cao 44px, màu theo nghĩa. */
export function ExecutionResultSegmented({ value, disabled, onChange }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Kết quả chấm"
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1.25fr 0.85fr',
        gap: 4,
        padding: 3,
        marginTop: 12,
        borderRadius: 'var(--radius-full)',
        background: 'var(--app-surface-sunken)',
        border: '1px solid var(--app-border)',
      }}
    >
      {OPTIONS.map((opt) => {
        const selected = value === opt.value
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            style={{
              height: 44,
              border: 'none',
              borderRadius: 'var(--radius-full)',
              fontSize: 14,
              fontWeight: selected ? 700 : 600,
              fontFamily: 'inherit',
              cursor: disabled ? 'default' : 'pointer',
              color: selected ? 'var(--app-on-dark)' : opt.color,
              background: selected ? opt.color : 'transparent',
              boxShadow: selected ? '0 2px 8px rgba(15, 23, 42, 0.18)' : 'none',
              opacity: disabled && !selected ? 0.55 : 1,
              transition: 'background-color 0.15s, color 0.15s',
              WebkitTapHighlightColor: opt.tint,
            }}
          >
            {selected ? '✓ ' : ''}
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
