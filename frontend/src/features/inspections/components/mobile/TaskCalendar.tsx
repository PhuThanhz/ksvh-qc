import { Calendar } from 'antd-mobile'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { InspectionTaskList } from './InspectionTaskList'
import { DUE_TONE_STYLE, dueInfo } from './taskDue'

interface Props {
  tasks?: InspectionResponse[]
  loading?: boolean
  currentUserId?: number
}

const DAY_KEY = 'YYYY-MM-DD'

/** Tab Lịch trên /qc: lịch tháng đánh dấu số phiếu đến hạn mỗi ngày, bấm ngày để xem danh sách phiếu của ngày đó. */
export function TaskCalendar({ tasks, loading, currentUserId }: Props) {
  const [picked, setPicked] = useState<Date | null>(null)

  const byDay = useMemo(() => {
    const map = new Map<string, InspectionResponse[]>()
    for (const t of tasks ?? []) {
      if (!t.dueDate) continue
      const key = dayjs(t.dueDate).format(DAY_KEY)
      map.set(key, [...(map.get(key) ?? []), t])
    }
    return map
  }, [tasks])

  // Chưa chọn ngày → mở sẵn ngày gần nhất (từ hôm nay) có phiếu đến hạn, không có thì hôm nay
  const today = dayjs().format(DAY_KEY)
  const firstDueDay = [...byDay.keys()].sort().find((k) => k >= today)
  const selected = picked ?? dayjs(firstDueDay ?? today).toDate()

  const noDueCount = (tasks ?? []).filter((t) => !t.dueDate).length
  const selectedKey = dayjs(selected).format(DAY_KEY)
  const dayTasks = byDay.get(selectedKey) ?? []

  const renderLabel = (date: Date) => {
    const list = byDay.get(dayjs(date).format(DAY_KEY))
    if (!list) return null
    const style = DUE_TONE_STYLE[dueInfo(list[0]?.dueDate).tone]
    return (
      <span
        style={{
          display: 'inline-block',
          minWidth: 18,
          padding: '0 5px',
          borderRadius: 999,
          fontSize: 10,
          fontWeight: 700,
          lineHeight: '16px',
          color: style.color,
          background: style.background,
        }}
      >
        {list.length}
      </span>
    )
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 360px), 1fr))', gap: 16, alignItems: 'start' }}>
      <div style={{ background: 'var(--app-surface)', border: '1px solid var(--app-border)', borderRadius: 16, overflow: 'hidden' }}>
        <Calendar
          selectionMode="single"
          weekStartsOn="Monday"
          value={selected}
          onChange={(d) => d && setPicked(d)}
          renderLabel={renderLabel}
        />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: '8px 14px 12px', fontSize: 12, color: 'var(--app-text-secondary)' }}>
          <span><b style={{ color: 'var(--app-danger)' }}>●</b> Quá hạn</span>
          <span><b style={{ color: 'var(--app-warning)' }}>●</b> Hôm nay / sắp đến hạn</span>
          <span><b style={{ color: 'var(--app-text-muted)' }}>●</b> Còn thời gian</span>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--app-text)' }}>
          Hạn ngày {dayjs(selected).format('DD/MM/YYYY')} · {dayTasks.length} phiếu
        </div>
        {noDueCount > 0 && (
          <div style={{ fontSize: 12, color: 'var(--app-text-secondary)' }}>
            {noDueCount} phiếu chưa có hạn (phiếu đột xuất không theo kế hoạch) – xem ở tab Việc.
          </div>
        )}
        <InspectionTaskList
          tasks={dayTasks}
          loading={loading}
          currentUserId={currentUserId}
          emptyText="Không có phiếu đến hạn ngày này"
        />
      </div>
    </div>
  )
}
