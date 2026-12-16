import { CheckOutlined, CloseOutlined, MinusOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'
import type { ItemResult } from '@/features/inspections/inspection.types'

type RatedResult = Exclude<ItemResult, 'UNRATED'>

const OPTIONS: { value: RatedResult; label: string; tone: string; icon: ReactNode }[] = [
  { value: 'PASS', label: 'Đạt', tone: 'pass', icon: <CheckOutlined /> },
  { value: 'FAIL', label: 'Không đạt', tone: 'fail', icon: <CloseOutlined /> },
  { value: 'NA', label: 'N/A', tone: 'na', icon: <MinusOutlined /> },
]

interface Props {
  value: ItemResult
  disabled?: boolean
  onChange: (value: RatedResult) => void
}

/** Bộ nút chấm Đạt / Không đạt / N/A kiểu Apple Segmented gọn sắc nét. */
export function ExecutionResultSegmented({ value, disabled, onChange }: Props) {
  return (
    <div className="qc-result-seg" role="radiogroup" aria-label="Kết quả chấm">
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
            className={[
              'qc-result-seg__btn',
              selected ? `qc-result-seg__btn--${opt.tone}` : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            <span className="qc-result-seg__icon">{opt.icon}</span>
            <span>{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
