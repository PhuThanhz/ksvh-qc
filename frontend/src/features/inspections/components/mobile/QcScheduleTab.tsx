import {
  CheckCircleFilled,
  ClockCircleOutlined,
  LeftOutlined,
  RightOutlined,
  ShopOutlined,
} from '@ant-design/icons'
import { Button, ErrorBlock, Tag } from 'antd-mobile'
import dayjs, { type Dayjs } from 'dayjs'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router'
import { QcScheduleCalendarCard } from './QcScheduleCalendarCard'
import { getScheduleItemTone } from './schedule.utils'
import { useMySchedule } from '@/features/inspections/hooks/useInspectionData'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL } from '@/features/inspections/inspection.types'

function getStatusBadge(it: MyScheduleItem): { label: string; color: 'success' | 'warning' | 'primary' | 'default' } {
  if (it.inspectionStatus === 'COMPLETED') return { label: 'Hoàn thành', color: 'success' }
  if (it.inspectionStatus === 'AWAITING_ACK') return { label: 'Chờ CHT xác nhận', color: 'warning' }
  if (it.inspectionStatus === 'SUBMITTED') return { label: 'Đang xử lý lỗi', color: 'primary' }
  if (it.inspectionStatus === 'IN_PROGRESS') return { label: 'Đang chấm', color: 'warning' }
  if (it.inspectionStatus === 'ASSIGNED') return { label: 'Được giao', color: 'primary' }
  if (it.planStatus === 'PENDING_APPROVAL') return { label: 'Kế hoạch chờ duyệt', color: 'warning' }
  return { label: 'Lịch dự kiến', color: 'default' }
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="qc-filter-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            aria-label="Tháng trước"
            onClick={() => {
              setMonthCursor((m) => m.subtract(1, 'month'))
              setSelectedDate(null)
            }}
            style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
          >
            <LeftOutlined style={{ fontSize: 12 }} />
          </button>
          <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', minWidth: 132, textAlign: 'center' }}>
            Tháng {monthCursor.format('MM/YYYY')}
          </div>
          <button
            type="button"
            aria-label="Tháng sau"
            onClick={() => {
              setMonthCursor((m) => m.add(1, 'month'))
              setSelectedDate(null)
            }}
            style={{ width: 32, height: 32, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer' }}
          >
            <RightOutlined style={{ fontSize: 12 }} />
          </button>
          <Button
            size="mini"
            fill="outline"
            color="primary"
            onClick={() => {
              setMonthCursor(dayjs().startOf('month'))
              setSelectedDate(null)
            }}
          >
            Hôm nay
          </Button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 12 }}>
          <span style={{ background: '#f1f5f9', padding: '4px 10px', borderRadius: 999, fontWeight: 600, color: '#334155' }}>
            Tổng tháng: <b>{stats.total}</b>
          </span>
          <span style={{ background: '#ecfdf5', padding: '4px 10px', borderRadius: 999, fontWeight: 600, color: '#047857' }}>
            Đã xong: <b>{stats.done}</b>
          </span>
          <span style={{ background: '#eff6ff', padding: '4px 10px', borderRadius: 999, fontWeight: 600, color: '#1d4ed8' }}>
            Cần chấm: <b>{stats.active}</b>
          </span>
          {stats.planned > 0 && (
            <span style={{ background: '#fffbeb', padding: '4px 10px', borderRadius: 999, fontWeight: 600, color: '#b45309' }}>
              Dự kiến: <b>{stats.planned}</b>
            </span>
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

        <div className="qc-surface-card">
          <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', marginBottom: 12 }}>
            {selectedDate
              ? `Chi tiết ngày ${dayjs(selectedDate).format('DD/MM/YYYY')} (${displayedItems.length})`
              : `Lịch trình công tác tháng ${monthCursor.format('MM/YYYY')} (${displayedItems.length})`}
          </div>

          {displayedItems.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {displayedItems.map((it, idx) => {
                const badge = getStatusBadge(it)
                const d = dayjs(it.date)
                const isActionable = (it.inspectionStatus === 'ASSIGNED' || it.inspectionStatus === 'IN_PROGRESS') && canPerform
                return (
                  <div
                    key={`${it.assignmentId ?? 'ins'}-${it.inspectionId ?? idx}`}
                    style={{
                      display: 'flex',
                      gap: 12,
                      padding: 12,
                      borderRadius: 12,
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div
                      style={{
                        width: 54,
                        padding: '6px 4px',
                        borderRadius: 10,
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        textAlign: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <div style={{ fontSize: 10.5, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>
                        {d.format('ddd')}
                      </div>
                      <div style={{ fontSize: 18, fontWeight: 800, color: '#0f172a', lineHeight: 1.15 }}>{d.format('DD')}</div>
                      <div style={{ fontSize: 10.5, color: '#64748b' }}>T{d.format('MM')}</div>
                    </div>

                    <div style={{ flex: '1 1 200px', minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 3 }}>
                        <Tag color={badge.color}>{badge.label}</Tag>
                        <span style={{ fontSize: 11.5, color: '#475569', fontWeight: 600 }}>
                          {it.planCode || INSPECTION_KIND_LABEL[it.inspectionType]}
                        </span>
                        {!it.exactDate && (
                          <span style={{ fontSize: 11, color: '#b45309' }}>
                            <ClockCircleOutlined /> Hạn kế hoạch
                          </span>
                        )}
                      </div>
                      <div style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
                        <ShopOutlined style={{ color: '#0b4fd8', marginRight: 5 }} />
                        {it.restaurantName ?? `Nhà hàng #${it.restaurantId}`}
                      </div>
                      <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>
                        {it.topicNames.length > 0 ? it.topicNames.join(', ') : it.templateName || it.planTitle || 'Kiểm tra tiêu chuẩn'}
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginLeft: 'auto' }}>
                      {it.complianceScore != null && (
                        <span style={{ fontWeight: 700, fontSize: 13, color: Number(it.complianceScore) >= 85 ? '#059669' : '#d97706' }}>
                          <CheckCircleFilled style={{ marginRight: 4 }} />
                          {Number(it.complianceScore).toFixed(1)}%
                        </span>
                      )}
                      {it.inspectionId && (
                        <Button
                          size="small"
                          color={isActionable ? 'primary' : 'default'}
                          fill={isActionable ? 'solid' : 'outline'}
                          onClick={() => navigate(`/qc/execute/${it.inspectionId}`)}
                        >
                          {isActionable ? 'Chấm phiếu' : 'Xem phiếu'}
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
                description="Chọn ngày có dấu chấm màu trên lịch hoặc chuyển sang tháng khác để xem lịch công tác."
              />
            )
          )}
        </div>
      </div>
    </div>
  )
}
