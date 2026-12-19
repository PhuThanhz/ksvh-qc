export interface FilterChipOption<T extends string> {
  value: T
  label: string
  count?: number
  /** Chấm màu nhỏ trước chữ (vd. mức rủi ro). */
  dotColor?: string
}

export interface FilterChipsProps<T extends string> {
  /** Tên nhóm lọc cho trình đọc màn hình. */
  label: string
  value: T
  options: readonly FilterChipOption<T>[]
  onChange: (value: T) => void
  /** Luôn xuống dòng thay vì cuộn ngang trên điện thoại. */
  wrap?: boolean
}

/** Hàng viên lọc dùng chung toàn phần mềm: viên thường xám nhạt, viên đang chọn xanh nhạt chữ xanh. */
export function FilterChips<T extends string>({ label, value, options, onChange, wrap }: FilterChipsProps<T>) {
  return (
    <div className={wrap ? 'ui-chips ui-chips--wrap' : 'ui-chips'} role="tablist" aria-label={label}>
      {options.map((opt) => (
        <button key={opt.value} type="button" role="tab" aria-selected={opt.value === value}
          className="ui-chip" onClick={() => onChange(opt.value)}>
          {opt.dotColor && <i className="ui-chip__dot" style={{ background: opt.dotColor }} aria-hidden="true" />}
          <span>{opt.label}</span>
          {opt.count !== undefined && <span className="ui-count">{opt.count}</span>}
        </button>
      ))}
    </div>
  )
}
