import { useState } from 'react'
import { FilterSheet } from './FilterSheet'
import { QcSelect } from './QcSelect'
import { RestaurantPicker } from './RestaurantPicker'
import {
  EMPTY_TASK_DETAILS, TASK_DUE_OPTIONS, TASK_KIND_OPTIONS, TASK_MODE_OPTIONS,
  type TaskDetails, type TaskFilter, type TaskFilterOption,
} from './taskFilters'

interface Option {
  value: string
  label: string
}

interface Props {
  details: TaskDetails
  status: TaskFilter
  statuses: readonly TaskFilterOption[]
  restaurants: Option[]
  months: Option[]
  countMatches: (details: TaskDetails, status: TaskFilter) => number
  onApply: (details: TaskDetails, status: TaskFilter) => void
  onClose: () => void
}

export function TaskFilterSheet({ details, status, statuses, restaurants, months, countMatches, onApply, onClose }: Props) {
  const [draft, setDraft] = useState(details)
  const [draftStatus, setDraftStatus] = useState(status)
  const fields = [
    { key: 'kind', label: 'Loại kiểm tra', options: TASK_KIND_OPTIONS },
    { key: 'mode', label: 'Hình thức', options: TASK_MODE_OPTIONS },
    { key: 'due', label: 'Hạn chấm', options: TASK_DUE_OPTIONS },
    { key: 'month', label: 'Tháng', options: months },
  ] as const

  return (
    <FilterSheet
      open
      title="Bộ lọc công việc"
      applyLabel={`Xem ${countMatches(draft, draftStatus)} phiếu`}
      onApply={() => onApply(draft, draftStatus)}
      onReset={() => {
        setDraft(EMPTY_TASK_DETAILS)
        setDraftStatus('all')
      }}
      onClose={onClose}
    >
      <div className="qc-filter-fields">
        <div className="qc-filter-field">
          <span>Trạng thái</span>
          <QcSelect label="Trạng thái phiếu" value={draftStatus} onChange={setDraftStatus}
            options={statuses.map((option) => ({ value: option.key, label: option.label }))} />
        </div>
        {fields.map(({ key, label, options }) => (
          <div key={key} className="qc-filter-field">
            <span>{label}</span>
            <QcSelect label={label} value={draft[key]} onChange={(value) => setDraft({ ...draft, [key]: value })}
              options={[{ value: '', label: 'Tất cả' }, ...options]} />
          </div>
        ))}
        <RestaurantPicker value={draft.restaurant} options={[{ value: '', label: 'Tất cả nhà hàng' }, ...restaurants]}
          onChange={(restaurant) => setDraft({ ...draft, restaurant })} />
      </div>
    </FilterSheet>
  )
}
