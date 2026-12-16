import type { Dayjs } from 'dayjs'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

interface Props {
  weekDays: Dayjs[]
  cursor: Dayjs
  todayStr: string
  byDate: Map<string, MyScheduleItem[]>
  onSelectDay: (day: Dayjs) => void
}

/** Dải chọn ngày 7 ô kiểu iOS Calendar cho chế độ xem Ngày. */
export function QcScheduleDayStrip({ weekDays, cursor, todayStr, byDate, onSelectDay }: Props) {
  const activeKey = cursor.format('YYYY-MM-DD')
  return (
    <div className="qc-cal-daystrip" role="listbox" aria-label="Chọn ngày trong tuần">
      {weekDays.map((d, idx) => {
        const key = d.format('YYYY-MM-DD')
        const isSelected = key === activeKey
        const isToday = key === todayStr
        const count = (byDate.get(key) ?? []).length
        return (
          <button
            key={key}
            type="button"
            role="option"
            aria-selected={isSelected}
            className={[
              'qc-cal-daystrip__item',
              isToday ? 'qc-cal-daystrip__item--today' : '',
              isSelected ? 'qc-cal-daystrip__item--selected' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onSelectDay(d)}
          >
            <span className="qc-cal-daystrip__wd">{WEEKDAYS[idx]}</span>
            <span className="qc-cal-daystrip__num">{d.date()}</span>
            <span className="qc-cal-daystrip__count">{count > 0 ? `${count}` : '·'}</span>
          </button>
        )
      })}
    </div>
  )
}
