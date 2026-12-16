import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import { Select, Tooltip } from 'antd'
import type { Dayjs } from 'dayjs'
import { QcScheduleDayStrip } from './QcScheduleDayStrip'
import { QcScheduleWeekView } from './QcScheduleWeekView'
import { getScheduleItemTone, getScheduleKindMeta } from './schedule.utils'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export type CalendarViewMode = 'day' | 'week' | 'month' | 'kanban' | 'agenda'
export type ScheduleKindFilter = 'ALL' | 'PERIODIC' | 'SURPRISE' | 'VERIFICATION'

export interface ScheduleStats {
  total: number
  done: number
  active: number
  planned: number
}

interface Props {
  viewMode: CalendarViewMode
  onChangeViewMode: (mode: CalendarViewMode) => void
  kindFilter: ScheduleKindFilter
  onChangeKindFilter: (kind: ScheduleKindFilter) => void
  cursor: Dayjs
  monthCursor: Dayjs
  calendarDays: Dayjs[]
  weekDays: Dayjs[]
  todayStr: string
  selectedDate: string | null
  byDate: Map<string, MyScheduleItem[]>
  stats: ScheduleStats
  onSelectDate: (date: string | null) => void
  onSelectDay: (day: Dayjs) => void
  onPrev: () => void
  onNext: () => void
  onToday: () => void
}

function DayHoverContent({ dateLabel, items }: { dateLabel: string; items: MyScheduleItem[] }) {
  return (
    <div className="qc-cal-tooltip">
      <div className="qc-cal-tooltip__head">
        {dateLabel} · {items.length} phiếu
      </div>
      {items.slice(0, 5).map((ev, i) => {
        const tone = getScheduleItemTone(ev)
        const kind = getScheduleKindMeta(ev.inspectionType)
        return (
          <div key={i} className="qc-cal-tooltip__item">
            <span className={`qc-cal-tooltip__bar qc-cal-bar--${tone}`} />
            <span className="qc-cal-tooltip__name">{ev.restaurantName ?? `Nhà hàng #${ev.restaurantId}`}</span>
            <span className={`qc-kind-tag qc-kind-tag--${kind.tone}`}>{kind.label}</span>
          </div>
        )
      })}
      {items.length > 5 && <div className="qc-cal-tooltip__more">+{items.length - 5} cơ sở khác</div>}
    </div>
  )
}

function getDayTone(items: MyScheduleItem[]): 'done' | 'active' | 'pending' {
  const tones = items.map(getScheduleItemTone)
  if (tones.includes('active')) return 'active'
  if (tones.every((t) => t === 'done')) return 'done'
  return 'pending'
}

export function QcScheduleCalendarCard({
  viewMode,
  onChangeViewMode,
  kindFilter,
  onChangeKindFilter,
  cursor,
  monthCursor,
  calendarDays,
  weekDays,
  todayStr,
  selectedDate,
  byDate,
  stats,
  onSelectDate,
  onSelectDay,
  onPrev,
  onNext,
  onToday,
}: Props) {
  const headerTitle =
    viewMode === 'day'
      ? cursor.format('dddd, DD/MM/YYYY')
      : viewMode === 'week' && weekDays.length === 7
        ? `${weekDays[0]!.format('DD/MM')} – ${weekDays[6]!.format('DD/MM/YYYY')}`
        : `Tháng ${monthCursor.format('MM, YYYY')}`

  return (
    <div className="qc-surface-card">
      <div className="qc-cal-header">
        <div>
          <div className="qc-cal-title">{headerTitle}</div>
          <div className="qc-cal-subline">
            {stats.total} phiếu · {stats.done} xong · {stats.total - stats.done} chưa xong
          </div>
        </div>
        <div className="qc-cal-nav">
          <button type="button" className="qc-cal-today-btn" onClick={onToday}>
            Hôm nay
          </button>
          <button type="button" aria-label="Trước" className="qc-cal-nav-btn" onClick={onPrev}>
            <LeftOutlined style={{ fontSize: 11 }} />
          </button>
          <button type="button" aria-label="Sau" className="qc-cal-nav-btn" onClick={onNext}>
            <RightOutlined style={{ fontSize: 11 }} />
          </button>
        </div>
      </div>

      <div className="qc-cal-toolbar">
        <div className="qc-cal-switcher" role="tablist" aria-label="Chế độ xem lịch">
          {(
            [
              { key: 'day', label: 'Ngày' },
              { key: 'week', label: 'Tuần' },
              { key: 'month', label: 'Tháng' },
              { key: 'kanban', label: 'Kanban' },
              { key: 'agenda', label: 'Danh sách' },
            ] as const
          ).map((m) => (
            <button
              key={m.key}
              type="button"
              role="tab"
              aria-selected={viewMode === m.key}
              className={viewMode === m.key ? 'qc-cal-switcher__btn qc-cal-switcher__btn--active' : 'qc-cal-switcher__btn'}
              onClick={() => onChangeViewMode(m.key)}
            >
              {m.label}
            </button>
          ))}
        </div>

        <Select<ScheduleKindFilter>
          size="small"
          className="qc-cal-kind-select"
          value={kindFilter}
          onChange={onChangeKindFilter}
          popupMatchSelectWidth={false}
          aria-label="Lọc theo loại kiểm tra"
          options={[
            { value: 'ALL', label: 'Tất cả loại' },
            { value: 'PERIODIC', label: 'Định kỳ' },
            { value: 'SURPRISE', label: 'Đột xuất' },
            { value: 'VERIFICATION', label: 'Khắc phục' },
          ]}
        />
      </div>

      {viewMode === 'day' && (
        <QcScheduleDayStrip
          weekDays={weekDays}
          cursor={cursor}
          todayStr={todayStr}
          byDate={byDate}
          onSelectDay={onSelectDay}
        />
      )}

      {viewMode === 'month' && (
        <div className="qc-cal-board">
          <div className="qc-calendar-grid qc-calendar-grid--head">
            {WEEKDAYS.map((w) => (
              <div key={w} className="qc-calendar-weekday">{w}</div>
            ))}
          </div>

          <div className="qc-calendar-grid qc-calendar-grid--body">
            {calendarDays.map((d) => {
              const key = d.format('YYYY-MM-DD')
              const inMonth = d.month() === monthCursor.month()
              const isToday = key === todayStr
              const isSelected = key === selectedDate
              const dayEvents = byDate.get(key) ?? []
              const tone = dayEvents.length > 0 ? getDayTone(dayEvents) : null
              const cls = [
                'qc-calendar-day',
                !inMonth ? 'qc-calendar-day--outside' : '',
                isToday ? 'qc-calendar-day--today' : '',
                isSelected ? 'qc-calendar-day--selected' : '',
                dayEvents.length > 0 ? 'qc-calendar-day--has-events' : '',
              ]
                .filter(Boolean)
                .join(' ')

              const cell = (
                <button
                  key={key}
                  type="button"
                  className={cls}
                  onClick={() => onSelectDate(selectedDate === key ? null : key)}
                >
                  <span className="qc-calendar-day__num">{d.date()}</span>
                  {tone && <span className={`qc-cal-badge qc-cal-badge--${tone}`}>{dayEvents.length} phiếu</span>}
                </button>
              )

              return dayEvents.length > 0 ? (
                <Tooltip
                  key={key}
                  color="#ffffff"
                  placement="top"
                  mouseEnterDelay={0.1}
                  title={<DayHoverContent dateLabel={d.format('DD/MM/YYYY')} items={dayEvents} />}
                >
                  {cell}
                </Tooltip>
              ) : (
                cell
              )
            })}
          </div>
        </div>
      )}

      {viewMode === 'week' && (
        <QcScheduleWeekView
          weekDays={weekDays}
          todayStr={todayStr}
          selectedDate={selectedDate}
          byDate={byDate}
          onSelectDate={onSelectDate}
        />
      )}

      {viewMode !== 'agenda' && viewMode !== 'kanban' && viewMode !== 'day' && (
        <div className="qc-cal-legend">
          <div className="qc-cal-legend__items">
            <span className="qc-cal-legend__item">
              <span className="qc-cal-legend__bar qc-cal-bar--pending" /> Sắp chấm
            </span>
            <span className="qc-cal-legend__item">
              <span className="qc-cal-legend__bar qc-cal-bar--active" /> Đang chấm
            </span>
            <span className="qc-cal-legend__item">
              <span className="qc-cal-legend__bar qc-cal-bar--done" /> Đã xong
            </span>
          </div>
          {selectedDate && (
            <button
              type="button"
              onClick={() => onSelectDate(null)}
              style={{ border: 'none', background: 'none', color: '#007aff', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0 }}
            >
              Xem cả tháng
            </button>
          )}
        </div>
      )}
    </div>
  )
}
