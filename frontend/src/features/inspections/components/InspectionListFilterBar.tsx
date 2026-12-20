import { DatePicker, Select } from 'antd'
import dayjs from 'dayjs'
import { AdvancedFilter } from '@/components/data-entry/AdvancedFilter'
import { useOrgUnits } from '@/features/organizations/hooks/useOrganizations'
import { useUsers } from '@/features/users/hooks/useUsers'
import { PERMISSIONS, ROLES, usePermission } from '@/permissions'

// type (không phải interface) để dùng chung được với useListParams, vốn cần chỉ mục chuỗi
export type InspectionFilterValues = {
  keyword?: string
  restaurantId?: number
  inspectorId?: number
  month?: string
}

interface Props {
  values: InspectionFilterValues
  onChange: (patch: InspectionFilterValues) => void
}

const byLabel = (input: string, opt?: { label: string }) => !!opt && opt.label.toLowerCase().includes(input.trim().toLowerCase())

/** Bộ lọc biên bản: nhà hàng, chuyên viên, tháng. Trạng thái nằm ở tab ngay dưới nên không lặp lại ở đây. */
export function InspectionListFilterBar({ values, onChange }: Props) {
  const { can } = usePermission()
  const canPickInspector = can(PERMISSIONS.USER.READ)
  const restaurants = useOrgUnits({ unitType: 'RESTAURANT', page: 0, size: 200, active: true })
  const inspectors = useUsers({ page: 0, size: 200, active: true, role: ROLES.KSVH_INSPECTOR }, canPickInspector)
  return (
    <AdvancedFilter
      search={{
        placeholder: 'Tìm theo tên nhà hàng, mã phiếu...',
        value: values.keyword,
        onSearch: (keyword) => onChange({ keyword: keyword || undefined }),
      }}
      activeCount={[values.keyword, values.restaurantId, values.inspectorId, values.month].filter(Boolean).length}
      onReset={() => onChange({ keyword: undefined, restaurantId: undefined, inspectorId: undefined, month: undefined })}
    >
      <Select
        placeholder="Nhà hàng"
        allowClear
        showSearch={{ filterOption: byLabel }}
        value={values.restaurantId}
        onChange={(restaurantId?: number) => onChange({ restaurantId })}
        style={{ width: 220 }}
        options={(restaurants.data?.items ?? []).map((r) => ({ value: r.id, label: `${r.code} - ${r.name}` }))}
      />
      {canPickInspector && (
        <Select
          placeholder="Chuyên viên"
          allowClear
          showSearch={{ filterOption: byLabel }}
          value={values.inspectorId}
          onChange={(inspectorId?: number) => onChange({ inspectorId })}
          style={{ width: 200 }}
          options={(inspectors.data?.items ?? []).map((u) => ({ value: u.id, label: u.fullName }))}
        />
      )}
      <DatePicker
        picker="month"
        placeholder="Tháng"
        format="MM/YYYY"
        value={values.month ? dayjs(values.month) : null}
        onChange={(d) => onChange({ month: d?.startOf('month').format('YYYY-MM-DD') })}
        style={{ width: 140 }}
      />
    </AdvancedFilter>
  )
}
