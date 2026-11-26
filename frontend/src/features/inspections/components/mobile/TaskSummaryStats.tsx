import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { dueInfo } from './taskDue'

interface Props {
  tasks?: InspectionResponse[]
}

/** 3 số nhanh đầu trang /qc cho chuyên viên: Đang chấm · Cần làm · Quá hạn. */
export function TaskSummaryStats({ tasks }: Props) {
  const list = tasks ?? []
  const inProgress = list.filter((t) => t.status === 'IN_PROGRESS').length
  const overdue = list.filter((t) => dueInfo(t.dueDate).tone === 'overdue').length
  const stats = [
    { label: 'Đang chấm', value: inProgress, color: 'var(--app-warning)' },
    { label: 'Cần làm', value: list.length - inProgress, color: 'var(--app-info)' },
    { label: 'Quá hạn', value: overdue, color: overdue > 0 ? 'var(--app-danger)' : 'var(--app-text-muted)' },
  ]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, maxWidth: 560 }}>
      {stats.map((s) => (
        <div
          key={s.label}
          style={{
            background: 'var(--app-surface)',
            border: '1px solid var(--app-border)',
            borderRadius: 14,
            padding: '10px 12px',
          }}
        >
          <div style={{ fontSize: 22, fontWeight: 700, color: s.color, lineHeight: 1.1 }}>{s.value}</div>
          <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 2 }}>{s.label}</div>
        </div>
      ))}
    </div>
  )
}
