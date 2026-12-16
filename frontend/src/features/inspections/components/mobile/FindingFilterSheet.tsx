import { CheckOutlined, CloseOutlined, SearchOutlined, ShopOutlined } from '@ant-design/icons'
import { Popup } from 'antd-mobile'
import { useMemo, useState } from 'react'

export interface FindingSubFilters {
  risk: string
  due: 'ALL' | 'OVERDUE' | 'SOON'
  restaurantName: string
}

interface Props {
  open: boolean
  value: FindingSubFilters
  restaurants: string[]
  matchedCount: number
  onChange: (next: FindingSubFilters) => void
  onReset: () => void
  onClose: () => void
}

const RISK_OPTIONS = [
  { value: 'ALL', label: 'Tất cả', tone: 'neutral' },
  { value: 'M4', label: 'M4 · Nghiêm trọng', tone: 'm4' },
  { value: 'M3', label: 'M3 · Cao', tone: 'm3' },
  { value: 'M2', label: 'M2 · Trung bình', tone: 'm2' },
  { value: 'M1', label: 'M1 · Thấp', tone: 'm1' },
] as const

const DUE_OPTIONS: { value: FindingSubFilters['due']; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'OVERDUE', label: 'Quá hạn' },
  { value: 'SOON', label: 'Sắp hết hạn' },
]

/** Bảng lọc lỗi vi phạm trượt từ dưới lên kiểu iOS (màu rủi ro trực quan + danh sách nhà hàng có dấu tích). */
export function FindingFilterSheet({ open, value, restaurants, matchedCount, onChange, onReset, onClose }: Props) {
  const [restSearch, setRestSearch] = useState('')

  const visibleRestaurants = useMemo(() => {
    const kw = restSearch.trim().toLowerCase()
    if (!kw) return restaurants
    return restaurants.filter((r) => r.toLowerCase().includes(kw))
  }, [restaurants, restSearch])

  return (
    <Popup visible={open} onMaskClick={onClose} position="bottom" bodyClassName="qc-filter-sheet">
      <div className="qc-account__handle" aria-hidden />
      <div className="qc-filter-sheet__head">
        <span className="qc-filter-sheet__title">Bộ lọc lỗi vi phạm</span>
        <button type="button" aria-label="Đóng" className="qc-filter-sheet__close" onClick={onClose}>
          <CloseOutlined style={{ fontSize: 12 }} />
        </button>
      </div>

      <div className="qc-filter-sheet__body">
        <div className="qc-filter-sheet__group">
          <div className="qc-filter-sheet__label">Mức độ rủi ro</div>
          <div className="qc-filter-sheet__pills">
            {RISK_OPTIONS.map((opt) => {
              const active = value.risk === opt.value
              return (
                <button
                  key={opt.value}
                  type="button"
                  className={[
                    'qc-sheet-pill',
                    `qc-sheet-pill--${opt.tone}`,
                    active ? 'qc-sheet-pill--active' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  onClick={() => onChange({ ...value, risk: opt.value })}
                >
                  {opt.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="qc-filter-sheet__group">
          <div className="qc-filter-sheet__label">Hạn khắc phục</div>
          <div className="qc-sheet-segment">
            {DUE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={[
                  'qc-sheet-segment__btn',
                  value.due === opt.value ? 'qc-sheet-segment__btn--active' : '',
                  opt.value === 'OVERDUE' && value.due === 'OVERDUE' ? 'qc-sheet-segment__btn--danger' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => onChange({ ...value, due: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="qc-filter-sheet__group">
          <div className="qc-filter-sheet__label">Nhà hàng / Cơ sở</div>
          {restaurants.length > 5 && (
            <label className="qc-task-search" style={{ marginBottom: 8 }}>
              <SearchOutlined className="qc-task-search__icon" />
              <input
                type="search"
                value={restSearch}
                onChange={(e) => setRestSearch(e.target.value)}
                placeholder="Tìm nhanh nhà hàng..."
              />
            </label>
          )}
          <div className="qc-sheet-list">
            <button
              type="button"
              className={value.restaurantName === 'ALL' ? 'qc-sheet-row qc-sheet-row--active' : 'qc-sheet-row'}
              onClick={() => onChange({ ...value, restaurantName: 'ALL' })}
            >
              <span className="qc-sheet-row__label">Tất cả nhà hàng</span>
              {value.restaurantName === 'ALL' && <CheckOutlined className="qc-sheet-row__check" />}
            </button>
            {visibleRestaurants.map((name) => {
              const active = value.restaurantName === name
              return (
                <button
                  key={name}
                  type="button"
                  className={active ? 'qc-sheet-row qc-sheet-row--active' : 'qc-sheet-row'}
                  onClick={() => onChange({ ...value, restaurantName: name })}
                >
                  <ShopOutlined className="qc-sheet-row__icon" />
                  <span className="qc-sheet-row__label">{name}</span>
                  {active && <CheckOutlined className="qc-sheet-row__check" />}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className="qc-filter-sheet__foot">
        <button type="button" className="qc-filter-sheet__reset" onClick={onReset}>
          Đặt lại
        </button>
        <button type="button" className="qc-filter-sheet__apply" onClick={onClose}>
          Xem {matchedCount} lỗi
        </button>
      </div>
    </Popup>
  )
}
