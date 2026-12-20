import { FilterSheet } from './FilterSheet'
import { RestaurantPicker } from './RestaurantPicker'
import { FilterChips } from '@/components/data-entry/FilterChips'
import { SegmentedTabs } from '@/components/data-entry/SegmentedTabs'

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
  { value: 'ALL', label: 'Tất cả' },
  { value: 'M4', label: 'M4 · Nghiêm trọng' },
  { value: 'M3', label: 'M3 · Cao' },
  { value: 'M2', label: 'M2 · Trung bình' },
  { value: 'M1', label: 'M1 · Thấp' },
]

const DUE_OPTIONS: { value: FindingSubFilters['due']; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'OVERDUE', label: 'Quá hạn' },
  { value: 'SOON', label: 'Sắp hết hạn' },
]

/** Bộ lọc lỗi vi phạm: mức rủi ro, hạn khắc phục, nhà hàng. Chọn là áp dụng ngay. */
export function FindingFilterSheet({ open, value, restaurants, matchedCount, onChange, onReset, onClose }: Props) {
  return (
    <FilterSheet open={open} title="Bộ lọc lỗi vi phạm" applyLabel={`Xem ${matchedCount} lỗi`} onApply={onClose} onReset={onReset} onClose={onClose}>
      <div className="qc-filter-sheet__group">
        <div className="qc-filter-sheet__label">Mức độ rủi ro</div>
        <FilterChips label="Mức độ rủi ro" wrap value={value.risk} options={RISK_OPTIONS}
          onChange={(risk) => onChange({ ...value, risk })} />
      </div>
      <div className="qc-filter-sheet__group">
        <div className="qc-filter-sheet__label">Hạn khắc phục</div>
        <SegmentedTabs label="Hạn khắc phục" value={value.due} options={DUE_OPTIONS}
          onChange={(due) => onChange({ ...value, due })} />
      </div>
      {restaurants.length > 1 && <RestaurantPicker value={value.restaurantName}
        options={[{ value: 'ALL', label: 'Tất cả nhà hàng' }, ...restaurants.map((name) => ({ value: name, label: name }))]}
        onChange={(restaurantName) => onChange({ ...value, restaurantName })} />}
    </FilterSheet>
  )
}
