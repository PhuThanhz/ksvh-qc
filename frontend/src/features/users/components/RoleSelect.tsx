import { Select } from 'antd'
import { useState } from 'react'
import { useRoles } from '@/features/roles'

export interface RoleSelectProps {
  value: string[]
  onChange: (codes: string[]) => void
}

/** Chọn nhiều vai trò (giá trị = mã role). */
export function RoleSelect({ value, onChange }: RoleSelectProps) {
  const roles = useRoles()
  const [searching, setSearching] = useState(false)
  return (
    <Select<string[]>
      mode="multiple"
      placeholder="Chọn vai trò"
      loading={roles.isFetching}
      value={value}
      onChange={onChange}
      // Chỉ tô sẵn dòng đầu khi đang gõ tìm: nếu không, bấm Tab để sang ô khác sẽ tự thêm vai trò đầu danh sách
      defaultActiveFirstOption={searching}
      showSearch={{ optionFilterProp: 'label', onSearch: (text) => setSearching(text.trim() !== '') }}
      options={(roles.data ?? []).map((r) => ({ value: r.code, label: r.name }))}
    />
  )
}
