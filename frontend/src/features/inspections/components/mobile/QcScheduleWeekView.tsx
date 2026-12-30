import type { Dayjs } from 'dayjs'
import { getScheduleItemTone, isScheduleItemLate, getScheduleKindMeta } from './schedule.utils'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'

const WEEKDAY_NAMES = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

interface Props {
  weekDays: Dayjs[]
  todayStr: string
  selectedDate: string | null
  byDate: Map<string, MyScheduleItem[]>
  onSelectDate: (date: string | null) => void
  /** Cửa hàng trưởng: không hiện nhãn trễ lịch của chuyên viên. */
  storeView?: boolean
}

/** Chế độ xem Tuần kiểu Apple Calendar: hiện thẳng tên nhà hàng từng ngày trong tuần. */
export function QcScheduleWeekView({ weekDays, todayStr, selectedDate, byDate, onSelectDate, storeView = false }: Props) {
  return (
    <div className="qc-cal-week">
      {weekDays.map((d, idx) => {
        const key = d.format('YYYY-MM-DD')
        const isToday = key === todayStr
        const isSelected = key === selectedDate
        const items = byDate.get(key) ?? []

        return (
          <div
            key={key}
            role="button"
            tabIndex={0}
            className={[
              'qc-cal-week__row',
              isSelected ? 'qc-cal-week__row--selected' : '',
              isToday ? 'qc-cal-week__row--today' : '',
              items.length === 0 ? 'qc-cal-week__row--empty' : '',
            ]
              .filter(Boolean)
              .join(' ')}
            onClick={() => onSelectDate(isSelected ? null : key)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') onSelectDate(isSelected ? null : key)
            }}
          >
            <div className="qc-cal-week__day">
              <span className="qc-cal-week__wd">{WEEKDAY_NAMES[idx]}</span>
              <span className="qc-cal-week__num">{d.format('DD')}</span>
            </div>

            <div className="qc-cal-week__events">
              {items.length === 0 ? (
                <span className="qc-cal-week__empty">Không có lịch</span>
              ) : (
                items.map((ev, i) => {
                  const tone = getScheduleItemTone(ev)
                  const kind = getScheduleKindMeta(ev.inspectionType)
                  const late = !storeView && isScheduleItemLate(ev, todayStr)
                  return (
                    <div key={`${ev.assignmentId ?? 'a'}-${ev.inspectionId ?? i}`} className={`qc-cal-week__pill qc-cal-pill--${tone}`}>
                      <span className="qc-cal-week__pill-name">{ev.restaurantName ?? `Nhà hàng #${ev.restaurantId}`}</span>
                      <span className="qc-cal-week__pill-note">
                        {kind.label}{late && <b>Trễ lịch</b>}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
