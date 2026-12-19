import { CloseCircleFilled, FilterOutlined, SearchOutlined } from '@ant-design/icons'

interface Props {
  label: string
  placeholder: string
  value: string
  onChange: (value: string) => void
  filterCount?: number
  onFilter?: () => void
}

export function QcListSearch({ label, placeholder, value, onChange, filterCount = 0, onFilter }: Props) {
  return (
    <div className="qc-task-search-row qc-search-bar">
      <div className="qc-task-search">
        <SearchOutlined className="qc-task-search__icon" aria-hidden="true" />
        <input type="search" aria-label={label} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
        {value && (
          <button type="button" aria-label="Xóa từ khóa" onClick={() => onChange('')}>
            <CloseCircleFilled aria-hidden="true" />
          </button>
        )}
      </div>
      {onFilter && (
        <button type="button" className={`qc-filter-trigger${filterCount ? ' qc-filter-trigger--active' : ''}`} onClick={onFilter} aria-haspopup="dialog">
          <FilterOutlined aria-hidden="true" /> Bộ lọc {filterCount > 0 && <span className="qc-filter-trigger__badge">{filterCount}</span>}
        </button>
      )}
    </div>
  )
}
