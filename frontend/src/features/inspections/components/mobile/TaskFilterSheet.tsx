import { CheckOutlined, CloseOutlined, SearchOutlined, ShopOutlined } from '@ant-design/icons'
import { Popup } from 'antd-mobile'
import { useMemo, useState } from 'react'

export interface TaskSubFilters {
  kind: string
  restaurantId: number | 'ALL'
  month: string
}

interface Props {
  open: boolean
  value: TaskSubFilters
  restaurantOptions: { value: number; label: string }[]
  monthOptions: { value: string; label: string }[]
  matchedCount: number
  onChange: (next: TaskSubFilters) => void
  onReset: () => void
  onClose: () => void
}

const KIND_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'PERIODIC', label: 'Định kỳ' },
  { value: 'SURPRISE', label: 'Đột xuất' },
  { value: 'VERIFICATION', label: 'Khắc phục' },
]

/** Bảng lọc trượt từ dưới lên kiểu iOS (Segmented + danh sách nhà hàng có dấu tích). */
export function TaskFilterSheet({
  open,
  value,
  restaurantOptions,
  monthOptions,
  matchedCount,
  onChange,
  onReset,
  onClose,
}: Props) {
  const [restSearch, setRestSearch] = useState('')

  const visibleRestaurants = useMemo(() => {
    const kw = restSearch.trim().toLowerCase()
    if (!kw) return restaurantOptions
    return restaurantOptions.filter((r) => r.label.toLowerCase().includes(kw))
  }, [restaurantOptions, restSearch])

  return (
    <Popup visible={open} onMaskClick={onClose} position="bottom" bodyClassName="qc-filter-sheet">
      <div className="qc-account__handle" aria-hidden />
      <div className="qc-filter-sheet__head">
        <span className="qc-filter-sheet__title">Bộ lọc phiếu kiểm tra</span>
        <button type="button" aria-label="Đóng" className="qc-filter-sheet__close" onClick={onClose}>
          <CloseOutlined style={{ fontSize: 12 }} />
        </button>
      </div>

      <div className="qc-filter-sheet__body">
        <div className="qc-filter-sheet__group">
          <div className="qc-filter-sheet__label">Loại kiểm tra</div>
          <div className="qc-sheet-segment">
            {KIND_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={value.kind === opt.value ? 'qc-sheet-segment__btn qc-sheet-segment__btn--active' : 'qc-sheet-segment__btn'}
                onClick={() => onChange({ ...value, kind: opt.value })}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="qc-filter-sheet__group">
          <div className="qc-filter-sheet__label">Tháng</div>
          <div className="qc-filter-sheet__pills">
            <button
              type="button"
              className={value.month === 'ALL' ? 'qc-sheet-pill qc-sheet-pill--neutral qc-sheet-pill--active' : 'qc-sheet-pill qc-sheet-pill--neutral'}
              onClick={() => onChange({ ...value, month: 'ALL' })}
            >
              Tất cả tháng
            </button>
            {monthOptions.map((m) => (
              <button
                key={m.value}
                type="button"
                className={value.month === m.value ? 'qc-sheet-pill qc-sheet-pill--neutral qc-sheet-pill--active' : 'qc-sheet-pill qc-sheet-pill--neutral'}
                onClick={() => onChange({ ...value, month: m.value })}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="qc-filter-sheet__group">
          <div className="qc-filter-sheet__label">Nhà hàng / Cơ sở</div>
          {restaurantOptions.length > 5 && (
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
              className={value.restaurantId === 'ALL' ? 'qc-sheet-row qc-sheet-row--active' : 'qc-sheet-row'}
              onClick={() => onChange({ ...value, restaurantId: 'ALL' })}
            >
              <span className="qc-sheet-row__label">Tất cả nhà hàng</span>
              {value.restaurantId === 'ALL' && <CheckOutlined className="qc-sheet-row__check" />}
            </button>
            {visibleRestaurants.map((r) => {
              const active = value.restaurantId === r.value
              return (
                <button
                  key={r.value}
                  type="button"
                  className={active ? 'qc-sheet-row qc-sheet-row--active' : 'qc-sheet-row'}
                  onClick={() => onChange({ ...value, restaurantId: r.value })}
                >
                  <ShopOutlined className="qc-sheet-row__icon" />
                  <span className="qc-sheet-row__label">{r.label}</span>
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
          Xem {matchedCount} phiếu
        </button>
      </div>
    </Popup>
  )
}
