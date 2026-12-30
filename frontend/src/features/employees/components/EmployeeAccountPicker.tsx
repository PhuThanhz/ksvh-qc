import { Select } from 'antd'
import { useMemo, useState } from 'react'
import { SEARCH_DEBOUNCE_MS } from '@/constants/app.constants'
import type { Employee } from '@/features/employees/employees.types'
import { useEmployees } from '@/features/employees/hooks/useEmployees'
import { useDebounce } from '@/hooks/useDebounce'

const PICKER_PAGE_SIZE = 20

export interface EmployeeAccountPickerProps {
  value: Employee | null
  onChange: (employee: Employee | null) => void
}

/** Chọn nhân viên đang làm việc mà chưa có tài khoản, tìm trên server. */
export function EmployeeAccountPicker({ value, onChange }: EmployeeAccountPickerProps) {
  const [keyword, setKeyword] = useState('')
  const debounced = useDebounce(keyword, SEARCH_DEBOUNCE_MS)
  const employees = useEmployees({
    page: 0,
    size: PICKER_PAGE_SIZE,
    keyword: debounced || undefined,
    hasAccount: false,
    active: true,
  })

  const list = useMemo(() => {
    const items = employees.data?.items ?? []
    return value && !items.some((e) => e.id === value.id) ? [value, ...items] : items
  }, [employees.data, value])

  return (
    <Select<number>
      showSearch={{ filterOption: false, onSearch: setKeyword }}
      allowClear
      placeholder="Chọn nhân viên chưa có tài khoản"
      loading={employees.isFetching}
      options={list.map((e) => ({ value: e.id, label: `${e.fullName} (${e.employeeCode})` }))}
      value={value?.id}
      onChange={(id) => onChange(list.find((e) => e.id === id) ?? null)}
      onOpenChange={(open) => {
        if (!open) setKeyword('')
      }}
      notFoundContent={employees.isFetching ? 'Đang tìm…' : 'Không có nhân viên phù hợp'}
    />
  )
}
