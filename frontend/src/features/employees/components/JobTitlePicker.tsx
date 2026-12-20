import { Select } from 'antd'
import { useMemo, useState, type CSSProperties } from 'react'
import { SEARCH_DEBOUNCE_MS } from '@/constants/app.constants'
import { useJobTitles } from '@/features/employees/hooks/useJobTitles'
import { useDebounce } from '@/hooks/useDebounce'

const PICKER_PAGE_SIZE = 50

export interface JobTitlePickerProps {
  value: number | null | undefined
  onChange: (id: number | null) => void
  /** Chức danh đang chọn, để hiện tên khi chưa nằm trong kết quả tìm kiếm. */
  current?: { id: number; name: string } | null
  placeholder?: string
  /** Mặc định chỉ hiện chức danh đang sử dụng. */
  includeInactive?: boolean
  style?: CSSProperties
}

/** Chọn chức danh trong danh mục, tìm trên server. */
export function JobTitlePicker({ value, onChange, current, placeholder, includeInactive, style }: JobTitlePickerProps) {
  const [keyword, setKeyword] = useState('')
  const debounced = useDebounce(keyword, SEARCH_DEBOUNCE_MS)
  const titles = useJobTitles({
    page: 0,
    size: PICKER_PAGE_SIZE,
    keyword: debounced || undefined,
    active: includeInactive ? undefined : true,
  })

  const options = useMemo(() => {
    const list = (titles.data?.items ?? []).map((t) => ({ value: t.id, label: t.name }))
    if (current && !list.some((o) => o.value === current.id)) list.unshift({ value: current.id, label: current.name })
    return list
  }, [titles.data, current])

  return (
    <Select<number>
      showSearch={{ filterOption: false, onSearch: setKeyword }}
      allowClear
      style={style}
      placeholder={placeholder ?? 'Chọn chức danh'}
      loading={titles.isFetching}
      options={options}
      value={value ?? undefined}
      onChange={(v) => onChange(v ?? null)}
      onOpenChange={(open) => {
        if (!open) setKeyword('')
      }}
      notFoundContent={titles.isFetching ? 'Đang tìm…' : 'Chưa có chức danh phù hợp'}
    />
  )
}
