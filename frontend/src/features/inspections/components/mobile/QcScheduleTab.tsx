import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import { Button, ErrorBlock } from 'antd-mobile'
import dayjs, { type Dayjs } from 'dayjs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { QcScheduleCalendarCard } from './QcScheduleCalendarCard'
import { getScheduleItemTone } from './schedule.utils'
import { useMySchedule } from '@/features/inspections/hooks/useInspectionData'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL } from '@/features/inspections/inspection.types'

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
  const [monthCursor, setMonthCursor] = useState<Dayjs>(() => dayjs().startOf('month'))
  const [selectedDate, setSelectedDate] = useState<string | null>(null)

  const from = monthCursor.startOf('month').subtract(7, 'day').format('YYYY-MM-DD')
  const to = monthCursor.endOf('month').add(7, 'day').format('YYYY-MM-DD')
  const { data: schedule = [], isLoading } = useMySchedule({ from, to })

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
    return Array.from({ length: 42 }, (_, idx) => gridStart.add(idx, 'day'))
  }, [monthCursor])

  const displayedItems = useMemo(
    () => (selectedDate ? (byDate.get(selectedDate) ?? []) : monthItems),
    [selectedDate, byDate, monthItems],
  )

  const stats = useMemo(() => {
    const done = monthItems.filter((i) => getScheduleItemTone(i) === 'done').length
    const active = monthItems.filter((i) => i.inspectionStatus === 'ASSIGNED' || i.inspectionStatus === 'IN_PROGRESS').length
    const planned = monthItems.length - done - active
    return { total: monthItems.length, done, active, planned }
  }, [monthItems])

  const goMonth = (delta: number) => {
    setMonthCursor((m) => m.add(delta, 'month'))
    setSelectedDate(null)
  }
  const isCurrentMonth = monthCursor.isSame(dayjs(), 'month')

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="qc-widget">
        <div className="qc-month-nav">
          <span className="qc-month-nav__title">Tháng {monthCursor.format('M, YYYY')}</span>
          {!isCurrentMonth && (
            <button
              type="button"
              className="qc-text-btn"
              onClick={() => {
                setMonthCursor(dayjs().startOf('month'))
                setSelectedDate(null)
              }}
            >
              Hôm nay
            </button>
          )}
          <button type="button" aria-label="Tháng trước" className="qc-icon-btn" onClick={() => goMonth(-1)}>
            <LeftOutlined />
          </button>
          <button type="button" aria-label="Tháng sau" className="qc-icon-btn" onClick={() => goMonth(1)}>
            <RightOutlined />
          </button>
        </div>
        <div className="qc-stats">
          <div className="qc-stats__item">
            <div className="qc-stats__value">{stats.total}</div>
            <div className="qc-stats__label">Tổng tháng</div>
          </div>
          <div className="qc-stats__item">
            <div className="qc-stats__value qc-tone--blue">{stats.active}</div>
            <div className="qc-stats__label">Cần chấm</div>
          </div>
          <div className="qc-stats__item">
            <div className="qc-stats__value qc-tone--green">{stats.done}</div>
            <div className="qc-stats__label">Đã xong</div>
          </div>
          {stats.planned > 0 && (
            <div className="qc-stats__item">
              <div className="qc-stats__value qc-tone--gray">{stats.planned}</div>
              <div className="qc-stats__label">Dự kiến</div>
            </div>
          )}
        </div>
      </div>

      <div className="qc-schedule-split">
        <QcScheduleCalendarCard
          monthCursor={monthCursor}
          calendarDays={calendarDays}
          todayStr={dayjs().format('YYYY-MM-DD')}
          selectedDate={selectedDate}
          byDate={byDate}
          onSelectDate={setSelectedDate}
        />

        <div className="qc-widget">
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>
            {selectedDate ? `Ngày ${dayjs(selectedDate).format('DD/MM/YYYY')}` : `Lịch trình tháng ${monthCursor.format('M')}`}
            <span style={{ marginLeft: 6, fontWeight: 400, color: 'var(--ios-label-3)' }}>{displayedItems.length}</span>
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
      </div>
    </div>
  )
}
