import { Select } from 'antd'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

interface Props<V extends string> {
  label: string
  value: V
  options: readonly { value: V; label: string }[]
  onChange: (value: V) => void
  /** `plain`: chữ trắng không nền, đặt thẳng trên hình nền. */
  plain?: boolean
  /** Gõ để tìm trong danh sách dài, không cần dấu. */
  searchable?: boolean
}

/** Ô chọn gọn kiểu iOS dùng chung cho các bộ lọc /qc. */
export function QcSelect<V extends string>({ label, value, options, onChange, plain = false, searchable = false }: Props<V>) {
  return (
    <Select<V>
      aria-label={label}
      className={plain ? 'qc-select qc-select--plain' : 'qc-select'}
      variant={plain ? 'borderless' : 'filled'}
      value={value}
      options={[...options]}
      onChange={onChange}
      popupMatchSelectWidth={searchable}
      showSearch={searchable && { filterOption: (input, option) => matchesSearch(foldSearchText(input), String(option?.label ?? '')) }}
    />
  )
}
