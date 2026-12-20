import { CheckOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { QcListSearch } from './QcListSearch'
import { QcSelect } from './QcSelect'
import { useIsMobile } from '@/hooks/useIsMobile'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

interface Props {
  value: string
  /** Mục đầu tiên là "Tất cả nhà hàng". */
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}

/** Chọn nhà hàng trong bộ lọc: điện thoại là danh sách có ô tìm, màn rộng là ô chọn gõ để tìm. */
export function RestaurantPicker({ value, options, onChange }: Props) {
  const isMobile = useIsMobile()
  const [search, setSearch] = useState('')

  if (!isMobile) {
    return (
      <div className="qc-filter-field">
        <span>Nhà hàng</span>
        <QcSelect searchable label="Nhà hàng" value={value} options={options} onChange={onChange} />
      </div>
    )
  }

  const query = foldSearchText(search)
  const visible = options.filter((option, index) => index === 0 || matchesSearch(query, option.label))
  return (
    <div className="qc-filter-sheet__group qc-filter-fields__full">
      <div className="qc-filter-sheet__label">Nhà hàng</div>
      <QcListSearch label="Tìm nhà hàng trong bộ lọc" placeholder="Tìm nhà hàng" value={search} onChange={setSearch} />
      <div className="qc-sheet-list">
        {visible.map((option) => {
          const active = option.value === value
          return (
            <button key={option.value} type="button" aria-pressed={active}
              className={active ? 'qc-sheet-row qc-sheet-row--active' : 'qc-sheet-row'} onClick={() => onChange(option.value)}>
              <span className="qc-sheet-row__label">{option.label}</span>
              {active && <CheckOutlined aria-hidden="true" className="qc-sheet-row__check" />}
            </button>
          )
        })}
        {query && visible.length === 1 && <p className="qc-list-message">Không tìm thấy nhà hàng phù hợp.</p>}
      </div>
    </div>
  )
}
