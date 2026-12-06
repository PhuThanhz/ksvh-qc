import { TASK_FILTER_OPTIONS, type TaskFilter } from './taskFilters'

interface Props {
  value: TaskFilter
  counts: Record<TaskFilter, number>
  onChange: (value: TaskFilter) => void
}

/**
 * Hàng chip lọc trạng thái phiếu: điện thoại cuộn ngang, iPad/PC tự xuống dòng.
 * Mỗi chip có chấm màu trùng màu nhãn trạng thái trên thẻ + số lượng.
 */
export function TaskFilterChips({ value, counts, onChange }: Props) {
  return (
    <div className="qc-task-chips" role="tablist" aria-label="Lọc theo trạng thái">
      {TASK_FILTER_OPTIONS.map((opt) => {
        const active = opt.key === value
        const count = counts[opt.key]
        const alert = (opt.key === 'overdue' || opt.key === 'has_findings') && count > 0
        return (
          <button
            key={opt.key}
            type="button"
            role="tab"
            aria-selected={active}
            className={[
              'qc-task-chip',
              active ? 'qc-task-chip--active' : '',
              alert ? 'qc-task-chip--alert' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onChange(opt.key)}
          >
            {opt.dot && <span className="qc-task-chip__dot" style={{ background: opt.dot }} />}
            <span className="qc-task-chip__label">{opt.label}</span>
            <span className="qc-task-chip__count">{count}</span>
          </button>
        )
      })}
    </div>
  )
}
