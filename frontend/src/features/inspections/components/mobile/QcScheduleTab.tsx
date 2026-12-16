import { Button, ErrorBlock } from 'antd-mobile'
import dayjs, { type Dayjs } from 'dayjs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { QcScheduleCalendarCard, type CalendarViewMode, type ScheduleKindFilter } from './QcScheduleCalendarCard'
import { QcScheduleKanbanView } from './QcScheduleKanbanView'
import { getScheduleItemTone } from './schedule.utils'
import { useMySchedule } from '@/features/inspections/hooks/useInspectionData'
import { INSPECTION_KIND_LABEL, type MyScheduleItem } from '@/features/inspections/inspection.types'

function getStatusBadge(it: MyScheduleItem): { label: string; tone: string } {
  if (it.inspectionStatus === 'COMPLETED') return { label: 'Hoàn thành', tone: 'green' }
  if (it.inspectionStatus === 'AWAITING_ACK') return { label: 'Chờ CHT xác nhận', tone: 'orange' }
  if (it.inspectionStatus === 'SUBMITTED') return { label: 'Đang xử lý lỗi', tone: 'purple' }
  if (it.inspectionStatus === 'IN_PROGRESS') return { label: 'Đang chấm', tone: 'orange' }
  if (it.inspectionStatus === 'ASSIGNED') return { label: 'Được giao', tone: 'blue' }
  if (it.planStatus === 'PENDING_APPROVAL') return { label: 'Kế hoạch chờ duyệt', tone: 'orange' }
  return { label: 'Lịch dự kiến', tone: 'gray' }
}

export function QcScheduleTab({ canPerform = true }: { canPerform?: boolean }) {
  const navigate = useNavigate()
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month')
  const [kindFilter, setKindFilter] = useState<ScheduleKindFilter>('ALL')
  const [cursor, setCursor] = useState<Dayjs>(() => dayjs())
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const monthCursor = cursor.startOf('month')

  const from = monthCursor.startOf('month').subtract(7, 'day').format('YYYY-MM-DD')
  const to = monthCursor.endOf('month').add(7, 'day').format('YYYY-MM-DD')
  const { data: rawSchedule = [], isLoading } = useMySchedule({ from, to })

  const schedule = useMemo(
    () => (kindFilter === 'ALL' ? rawSchedule : rawSchedule.filter((it) => it.inspectionType === kindFilter)),
    [rawSchedule, kindFilter],
  )

  const monthKey = monthCursor.format('YYYY-MM')
  const monthItems = useMemo(() => schedule.filter((it) => it.date.startsWith(monthKey)), [schedule, monthKey])

  const byDate = useMemo(() => {
    const map = new Map<string, MyScheduleItem[]>()
    for (const it of schedule) {
      const arr = map.get(it.date) ?? []
      arr.push(it)
      map.set(it.date, arr)
    }
    return map
  }, [schedule])

  const calendarDays = useMemo(() => {
    const startOfMonth = monthCursor.startOf('month')
    const startOffset = (startOfMonth.day() + 6) % 7
    const gridStart = startOfMonth.subtract(startOffset, 'day')
    const totalCells = Math.ceil((startOffset + monthCursor.daysInMonth()) / 7) * 7
    return Array.from({ length: totalCells }, (_, idx) => gridStart.add(idx, 'day'))
  }, [monthCursor])

  const weekDays = useMemo(() => {
    const offset = (cursor.day() + 6) % 7
    const weekStart = cursor.subtract(offset, 'day')
    return Array.from({ length: 7 }, (_, idx) => weekStart.add(idx, 'day'))
  }, [cursor])

  const displayedItems = useMemo(() => {
    if (viewMode === 'day') return byDate.get(cursor.format('YYYY-MM-DD')) ?? []
    if (selectedDate) return byDate.get(selectedDate) ?? []
    if (viewMode === 'week') {
      const keys = new Set(weekDays.map((d) => d.format('YYYY-MM-DD')))
      return schedule.filter((it) => keys.has(it.date))
    }
    return monthItems
  }, [selectedDate, viewMode, cursor, weekDays, schedule, byDate, monthItems])

  const stats = useMemo(() => {
    const done = monthItems.filter((i) => getScheduleItemTone(i) === 'done').length
    const active = monthItems.filter((i) => i.inspectionStatus === 'ASSIGNED' || i.inspectionStatus === 'IN_PROGRESS').length
    const planned = monthItems.length - done - active
    return { total: monthItems.length, done, active, planned }
  }, [monthItems])

  const isFullWidth = viewMode === 'agenda' || viewMode === 'kanban' || viewMode === 'day'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className={isFullWidth ? '' : 'qc-schedule-split'} style={isFullWidth ? { display: 'flex', flexDirection: 'column', gap: 14 } : undefined}>
        <QcScheduleCalendarCard
          viewMode={viewMode}
          onChangeViewMode={(m) => {
            setViewMode(m)
            if (m === 'agenda' || m === 'kanban' || m === 'day') setSelectedDate(null)
          }}
          kindFilter={kindFilter}
          onChangeKindFilter={setKindFilter}
          cursor={cursor}
          monthCursor={monthCursor}
          calendarDays={calendarDays}
          weekDays={weekDays}
          todayStr={dayjs().format('YYYY-MM-DD')}
          selectedDate={selectedDate}
          byDate={byDate}
          stats={stats}
          onSelectDate={setSelectedDate}
          onSelectDay={(d) => setCursor(d)}
          onPrev={() => {
            setCursor((c) => (viewMode === 'day' ? c.subtract(1, 'day') : viewMode === 'week' ? c.subtract(1, 'week') : c.subtract(1, 'month')))
            setSelectedDate(null)
          }}
          onNext={() => {
            setCursor((c) => (viewMode === 'day' ? c.add(1, 'day') : viewMode === 'week' ? c.add(1, 'week') : c.add(1, 'month')))
            setSelectedDate(null)
          }}
          onToday={() => {
            setCursor(dayjs())
            setSelectedDate(null)
          }}
        />

        {viewMode === 'kanban' ? (
          <QcScheduleKanbanView
            items={monthItems}
            canPerform={canPerform}
            onOpenInspection={(id) => navigate(`/qc/execute/${id}`)}
          />
        ) : (
        <div className="qc-surface-card">
          <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', marginBottom: 12 }}>
            {viewMode === 'day'
              ? `Lịch ngày ${cursor.format('DD/MM/YYYY')} (${displayedItems.length})`
              : selectedDate
                ? `Chi tiết ngày ${dayjs(selectedDate).format('DD/MM/YYYY')} (${displayedItems.length})`
                : `Lịch trình công tác tháng ${monthCursor.format('MM/YYYY')} (${displayedItems.length})`}
          </div>

          {displayedItems.length > 0 ? (
            <div className="qc-list" style={{ marginTop: 4 }}>
              {displayedItems.map((it, idx) => {
                const badge = getStatusBadge(it)
                const d = dayjs(it.date)
                const isActionable = (it.inspectionStatus === 'ASSIGNED' || it.inspectionStatus === 'IN_PROGRESS') && canPerform
                const facts = [it.planCode || INSPECTION_KIND_LABEL[it.inspectionType], !it.exactDate ? 'Hạn kế hoạch' : null]
                  .filter(Boolean)
                  .join(' · ')
                return (
                  <div key={`${it.assignmentId ?? 'ins'}-${it.inspectionId ?? idx}`} className="qc-list__row">
                    <div className="qc-list__date">
                      <div className="qc-list__dow">{d.format('ddd')}</div>
                      <div className="qc-list__day">{d.format('D')}</div>
                    </div>
                    <div className="qc-list__body">
                      <div style={{ fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>
                        {it.restaurantName ?? `Nhà hàng #${it.restaurantId}`}
                      </div>
                      <div className="qc-card__meta qc-card__meta--clamp">
                        {it.topicNames.length > 0 ? it.topicNames.join(', ') : it.templateName || it.planTitle || 'Kiểm tra tiêu chuẩn'}
                      </div>
                      <div className="qc-card__facts" style={{ marginTop: 4 }}>
                        <span className={`qc-status qc-tone--${badge.tone}`}>{badge.label}</span>
                        {facts && <span className="qc-card__fact">{facts}</span>}
                      </div>
                    </div>
                    <div className="qc-list__aside">
                      {it.complianceScore != null && (
                        <span className={`qc-card__score qc-tone--${Number(it.complianceScore) >= 85 ? 'green' : 'orange'}`}>
                          {Number(it.complianceScore).toFixed(1)}%
                        </span>
                      )}
                      {it.inspectionId && (
                        <Button
                          className={`qc-btn qc-btn--small ${isActionable ? 'qc-btn--filled' : 'qc-btn--gray'}`}
                          onClick={() => navigate(`/qc/execute/${it.inspectionId}`)}
                        >
                          {isActionable ? 'Chấm' : 'Xem'}
                        </Button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            !isLoading && (
              <ErrorBlock
                status="empty"
                style={{ '--image-height': '72px' }}
                title={selectedDate ? 'Không có lịch trong ngày này' : 'Chưa có lịch phân công trong tháng'}
                description="Chọn ngày có dấu chấm trên lịch hoặc chuyển sang tháng khác."
              />
            )
          )}
        </div>
        )}
      </div>
    </div>
  )
}
