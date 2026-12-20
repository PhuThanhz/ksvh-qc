import type { ReactNode } from 'react'

export interface SegmentedTabOption<T extends string> {
  value: T
  label: ReactNode
  count?: number
}

export interface SegmentedTabsProps<T extends string> {
  /** Tên thanh chọn cho trình đọc màn hình. */
  label: string
  value: T
  options: readonly SegmentedTabOption<T>[]
  onChange: (value: T) => void
  className?: string
}

/** Thanh chọn kiểu Apple dùng chung: rãnh xám, mục đang chọn là phím trắng. */
export function SegmentedTabs<T extends string>({ label, value, options, onChange, className }: SegmentedTabsProps<T>) {
  return (
    <div className={className ? `ui-seg ${className}` : 'ui-seg'} role="tablist" aria-label={label}>
      {options.map((opt) => (
        <button key={opt.value} type="button" role="tab" aria-selected={opt.value === value}
          className="ui-seg__item" onClick={() => onChange(opt.value)}>
          <span>{opt.label}</span>
          {opt.count !== undefined && <span className="ui-count">{opt.count}</span>}
        </button>
      ))}
    </div>
  )
}
