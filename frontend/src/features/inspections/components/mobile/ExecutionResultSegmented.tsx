import type { ItemResult } from '@/features/inspections/inspection.types'

type RatedResult = Exclude<ItemResult, 'UNRATED'>

const OPTIONS: { value: RatedResult; label: string; modifier: string }[] = [
  { value: 'PASS', label: 'Đạt', modifier: 'pass' },
  { value: 'FAIL', label: 'Không đạt', modifier: 'fail' },
  { value: 'NA', label: 'N/A', modifier: 'na' },
]

interface Props {
  value: ItemResult
  disabled?: boolean
  onChange: (value: RatedResult) => void
}

/** Nút chấm Đạt / Không đạt / N/A kiểu segmented control iOS: rãnh xám, mục chọn nổi trắng, chữ theo màu nghĩa. */
export function ExecutionResultSegmented({ value, disabled, onChange }: Props) {
  return (
    <div
      role="radiogroup"
      aria-label="Kết quả chấm"
      className={`ios-segmented ios-segmented--result${disabled ? ' ios-segmented--readonly' : ''}`}
    >
      {OPTIONS.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          disabled={disabled}
          onClick={() => onChange(opt.value)}
          className={`ios-segmented__item ios-segmented__item--${opt.modifier}`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}
