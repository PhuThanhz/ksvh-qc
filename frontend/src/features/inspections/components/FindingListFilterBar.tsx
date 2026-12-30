import { Select } from 'antd'
import { AdvancedFilter } from '@/components/data-entry/AdvancedFilter'
import type { FindingStatus } from '../inspection.types'
import type { FindingFocus } from '@/types/finding-focus.types'
import type { OrgUnit } from '@/features/organizations/organizations.types'

export interface FindingListFilterBarProps {
  keyword?: string
  restaurantId?: number
  status?: FindingStatus
  focus?: FindingFocus
  activeFilterCount: number
  restaurants: OrgUnit[]
  onSearch: (kw: string) => void
  onFilterStatus: (val?: FindingStatus) => void
  onFilterFocus: (val?: FindingFocus) => void
  onFilterRestaurant: (val?: number) => void
  onReset: () => void
}

const FOCUS_OPTIONS: { value: FindingFocus; label: string }[] = [
  { value: 'ACTIVE', label: 'Đang mở' },
  { value: 'OVERDUE', label: 'Đã quá hạn' },
  { value: 'HIGH_RISK', label: 'Rủi ro cao (M3, M4)' },
]

const DETAIL_STATUS_OPTIONS: { value: FindingStatus; label: string }[] = [
  { value: 'OPEN', label: 'Chờ phản hồi' },
  { value: 'CONFIRMED', label: 'Chờ khắc phục' },
  { value: 'APPEALED', label: 'Đang khiếu nại' },
  { value: 'APPEAL_MEETING', label: 'Họp khiếu nại' },
  { value: 'REMEDIATING', label: 'Đang khắc phục (quy trình cũ)' },
  { value: 'PENDING_VERIFICATION', label: 'Chờ nghiệm thu' },
  { value: 'CLOSED', label: 'Đã đóng (Đạt yêu cầu)' },
  { value: 'DISMISSED', label: 'Đã huỷ bỏ' },
]

export function FindingListFilterBar({
  keyword,
  restaurantId,
  status,
  focus,
  activeFilterCount,
  restaurants,
  onSearch,
  onFilterStatus,
  onFilterFocus,
  onFilterRestaurant,
  onReset,
}: FindingListFilterBarProps) {
  return (
    <AdvancedFilter
      search={{
        placeholder: 'Tìm kiếm mô tả vi phạm, khiếu nại, biện pháp khắc phục...',
        value: keyword,
        onSearch,
      }}
      activeCount={activeFilterCount}
      onReset={onReset}
    >
      <Select
        placeholder="Cơ sở vận hành"
        allowClear
        showSearch
        value={restaurantId}
        onChange={onFilterRestaurant}
        style={{ width: 240 }}
        filterOption={(input, opt) => (opt?.label as string)?.toLowerCase().includes(input.toLowerCase())}
        options={restaurants.map((r) => ({ value: r.id, label: `${r.code} - ${r.name}` }))}
      />

      <Select
        placeholder="Cần chú ý"
        allowClear
        value={focus}
        onChange={onFilterFocus}
        style={{ width: 180 }}
        options={FOCUS_OPTIONS}
      />

      <Select
        placeholder="Trạng thái chi tiết"
        allowClear
        value={status}
        onChange={onFilterStatus}
        style={{ width: 190 }}
        options={DETAIL_STATUS_OPTIONS}
      />
    </AdvancedFilter>
  )
}
