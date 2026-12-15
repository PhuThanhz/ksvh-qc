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
  const dotTone = (ev: MyScheduleItem) => {
    const tone = getScheduleItemTone(ev)
    return tone === 'done' ? 'green' : tone === 'active' ? 'orange' : 'blue'
  }

  return (
    <div className="qc-widget">
      {selectedDate && (
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -6 }}>
          <button type="button" className="qc-text-btn" onClick={() => onSelectDate(null)}>
            Xem cả tháng
          </button>
        </div>
      )}

      <div className="qc-calendar-grid" style={{ marginBottom: 2 }}>
        {WEEKDAYS.map((w) => (
          <div key={w} className="qc-cal__weekday">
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
              aria-label={`${d.format('DD/MM/YYYY')}${dayEvents.length ? ` · ${dayEvents.length} lịch` : ''}`}
              onClick={() => onSelectDate(isSelected ? null : key)}
            >
              <span style={{ fontSize: 16, fontWeight: isToday || isSelected ? 600 : 400 }}>{d.date()}</span>
              <span className="qc-cal__dots">
                {dayEvents.slice(0, 3).map((ev, i) => (
                  <span key={i} className={`qc-cal__dot ${isSelected ? '' : `qc-tone--${dotTone(ev)}`}`} />
                ))}
              </span>
            </button>
          )
        })}
      </div>

      <div className="qc-cal__legend">
        <span className="qc-tone--blue">
          <span className="qc-cal__dot" />
          <span style={{ color: 'var(--ios-label-2)' }}>Được giao</span>
        </span>
        <span className="qc-tone--orange">
          <span className="qc-cal__dot" />
          <span style={{ color: 'var(--ios-label-2)' }}>Đang chấm / Chờ duyệt</span>
        </span>
        <span className="qc-tone--green">
          <span className="qc-cal__dot" />
          <span style={{ color: 'var(--ios-label-2)' }}>Đã hoàn thành</span>
        </span>
      </div>
    </div>
  )
}
