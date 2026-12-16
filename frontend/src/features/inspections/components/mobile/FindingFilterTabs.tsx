export type FindingFilterKey = 'urgent' | 'pending' | 'all'

interface Props {
  value: FindingFilterKey
  urgentCount: number
  pendingCount: number
  totalCount: number
  onChange: (value: FindingFilterKey) => void
}

/** Thanh tab gạch chân lọc lỗi vi phạm (đồng bộ phong cách Apple với tab Việc chấm). */
export function FindingFilterTabs({ value, urgentCount, pendingCount, totalCount, onChange }: Props) {
  const options: { key: FindingFilterKey; label: string; count: number; alert: boolean }[] = [
    { key: 'urgent', label: 'Cần xử lý', count: urgentCount, alert: urgentCount > 0 },
    { key: 'pending', label: 'Chờ kết quả', count: pendingCount, alert: false },
    { key: 'all', label: 'Tất cả', count: totalCount, alert: false },
  ]

  return (
    <div className="qc-task-filter qc-task-filter--compact">
      <div className="qc-task-chips" role="tablist" aria-label="Lọc lỗi vi phạm">
        {options.map((opt) => {
          const active = value === opt.key
          return (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={active}
              className={[
                'qc-task-chip',
                active ? 'qc-task-chip--active' : '',
                opt.alert ? 'qc-task-chip--alert' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => onChange(opt.key)}
            >
              <span>{opt.label}</span>
              <span className="qc-task-chip__count">{opt.count}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
