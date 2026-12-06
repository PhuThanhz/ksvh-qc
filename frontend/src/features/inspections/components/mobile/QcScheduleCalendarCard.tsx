import { CalendarOutlined } from '@ant-design/icons'
import type { Dayjs } from 'dayjs'
import { getScheduleItemTone } from './schedule.utils'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

interface Props {
  monthCursor: Dayjs
  calendarDays: Dayjs[]
  todayStr: string
  selectedDate: string | null
  byDate: Map<string, MyScheduleItem[]>
  onSelectDate: (date: string | null) => void
}

export function QcScheduleCalendarCard({
  monthCursor,
  calendarDays,
  todayStr,
  selectedDate,
  byDate,
  onSelectDate,
}: Props) {
  return (
    <div className="qc-surface-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
        <span style={{ fontWeight: 700, fontSize: 14, color: '#0f172a' }}>
          <CalendarOutlined style={{ marginRight: 6, color: '#0b4fd8' }} />
          Lịch tháng {monthCursor.format('MM/YYYY')}
        </span>
        {selectedDate && (
          <button
            type="button"
            onClick={() => onSelectDate(null)}
            style={{ border: 'none', background: 'none', color: '#0b4fd8', fontSize: 12.5, fontWeight: 600, cursor: 'pointer' }}
          >
            Xem cả tháng
          </button>
        )}
      </div>

      <div className="qc-calendar-grid" style={{ marginBottom: 4 }}>
        {WEEKDAYS.map((w) => (
          <div key={w} style={{ textAlign: 'center', fontSize: 11.5, fontWeight: 600, color: '#64748b', padding: '4px 0' }}>
            {w}
          </div>
        ))}
      </div>

      <div className="qc-calendar-grid">
        {calendarDays.map((d) => {
          const key = d.format('YYYY-MM-DD')
          const inMonth = d.month() === monthCursor.month()
          const isToday = key === todayStr
          const isSelected = key === selectedDate
          const dayEvents = byDate.get(key) ?? []
          const cls = [
            'qc-calendar-day',
            !inMonth ? 'qc-calendar-day--outside' : '',
            isToday ? 'qc-calendar-day--today' : '',
            isSelected ? 'qc-calendar-day--selected' : '',
          ]
            .filter(Boolean)
            .join(' ')

          return (
            <button
              key={key}
              type="button"
              className={cls}
              onClick={() => onSelectDate(selectedDate === key ? null : key)}
            >
              <span style={{ fontSize: 12.5, fontWeight: isToday || isSelected || dayEvents.length > 0 ? 700 : 500 }}>
                {d.date()}
              </span>
              <div style={{ display: 'flex', gap: 3, height: 7, alignItems: 'center' }}>
                {dayEvents.slice(0, 3).map((ev, i) => {
                  const tone = getScheduleItemTone(ev)
                  const dotColor = isSelected
                    ? '#ffffff'
                    : tone === 'done'
                      ? '#10b981'
                      : tone === 'active'
                        ? '#f59e0b'
                        : '#0b4fd8'
                  return <span key={i} style={{ width: 6, height: 6, borderRadius: '50%', background: dotColor }} />
                })}
                {dayEvents.length > 3 && <span style={{ fontSize: 9, fontWeight: 700 }}>+{dayEvents.length - 3}</span>}
              </div>
            </button>
          )
        })}
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          marginTop: 12,
          paddingTop: 10,
          borderTop: '1px solid #f1f5f9',
          fontSize: 11.5,
          color: '#64748b',
        }}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0b4fd8' }} /> Được giao
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#f59e0b' }} /> Đang chấm / Chờ duyệt
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#10b981' }} /> Đã hoàn thành
        </span>
      </div>
    </div>
  )
}
