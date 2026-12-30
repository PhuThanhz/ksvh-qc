import dayjs, { type Dayjs } from 'dayjs'
import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { QcListSearch } from './QcListSearch'
import { QcSelect } from './QcSelect'
import { QcScheduleAgenda } from './QcScheduleAgenda'
import { QcScheduleCalendarCard, type CalendarViewMode, type ScheduleKindFilter } from './QcScheduleCalendarCard'
import { QcScheduleKanbanView } from './QcScheduleKanbanView'
import { getScheduleItemTone } from './schedule.utils'
import { useMySchedule } from '@/features/inspections/hooks/useInspectionData'
import { INSPECTION_KIND_LABEL, type MyScheduleItem } from '@/features/inspections/inspection.types'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

const VIEWS: CalendarViewMode[] = ['day', 'week', 'month', 'kanban', 'agenda']
const KINDS = ['PERIODIC', 'SURPRISE', 'VERIFICATION'] as const satisfies readonly ScheduleKindFilter[]
const STAGE_OPTIONS = [
  { value: '', label: 'Mọi trạng thái' }, { value: 'todo', label: 'Cần thực hiện' }, { value: 'done', label: 'Đã xong' },
]
const STORE_STAGE_OPTIONS = [STAGE_OPTIONS[0]!, { value: 'todo', label: 'Sắp kiểm tra' }, STAGE_OPTIONS[2]!]
const KIND_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Mọi loại' }, ...KINDS.map((value) => ({ value, label: INSPECTION_KIND_LABEL[value] })),
]
const DATE_FORMAT = 'YYYY-MM-DD'

interface Props {
  canPerform?: boolean
  /** Cửa hàng trưởng: chỉ lịch định kỳ, xem theo tháng. */
  storeView?: boolean
}

export function QcScheduleTab({ canPerform = true, storeView = false }: Props) {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const viewMode = VIEWS.find((mode) => mode === params.get('view') && !(storeView && mode === 'kanban')) ?? (storeView ? 'month' : 'week')
  const kind = KINDS.find((value) => value === params.get('kind')) ?? ''
  const stage = params.get('stage') ?? ''
  const keyword = params.get('q') ?? ''
  const date = params.get('date') ?? ''
  const cursor = useMemo(() => /^\d{4}-\d{2}-\d{2}$/.test(date) && dayjs(date).isValid() ? dayjs(date) : dayjs(), [date])
  const selectedDate = params.get('selected')
  const monthCursor = cursor.startOf('month')

  const update = (values: Record<string, string>) => setParams((prev) => {
    const next = new URLSearchParams(prev)
    for (const [key, value] of Object.entries(values)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next
  }, { replace: true, flushSync: true })
  const open = (id: number) => navigate(`/qc/execute/${id}`, { state: { returnTo: `/qc?${params.toString()}` } })
  const setDate = (day: Dayjs) => update({ date: day.format(DATE_FORMAT), selected: '' })
  const reset = () => update({ q: '', kind: '', stage: '' })

  const from = monthCursor.startOf('month').subtract(7, 'day').format('YYYY-MM-DD')
  const to = monthCursor.endOf('month').add(7, 'day').format('YYYY-MM-DD')
  const { data: rawSchedule = [], isLoading, isError, refetch } = useMySchedule({ from, to })

  const schedule = useMemo(() => {
    const query = foldSearchText(keyword)
    return rawSchedule.filter((item) => {
      if (storeView && item.inspectionType !== 'PERIODIC') return false
      if (kind && item.inspectionType !== kind) return false
      if (stage === 'done' && getScheduleItemTone(item) !== 'done') return false
      if (stage === 'todo' && item.inspectionStatus !== 'ASSIGNED' && item.inspectionStatus !== 'IN_PROGRESS') return false
      return matchesSearch(query, item.restaurantName, item.planCode, item.templateName, ...item.topicNames)
    })
  }, [rawSchedule, keyword, kind, stage, storeView])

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

  const statsItems = viewMode === 'kanban' ? monthItems : displayedItems
  const done = statsItems.filter((i) => getScheduleItemTone(i) === 'done').length
  const active = statsItems.filter((i) => i.inspectionStatus === 'ASSIGNED' || i.inspectionStatus === 'IN_PROGRESS').length
  const stats = { total: statsItems.length, done, active, planned: statsItems.length - done - active }

  const isFullWidth = viewMode === 'agenda' || viewMode === 'kanban' || viewMode === 'day'

  return (
    <div className="qc-results">
      <div className={`qc-controls qc-filter-row${storeView ? '' : ' qc-filter-row--schedule'}`}>
        <QcListSearch label="Tìm trong lịch" placeholder={storeView ? 'Tìm trong lịch' : 'Nhà hàng, mã kế hoạch'} value={keyword} onChange={(q) => update({ q })} />
        <QcSelect label="Trạng thái lịch" value={stage} options={storeView ? STORE_STAGE_OPTIONS : STAGE_OPTIONS} onChange={(value) => update({ stage: value })} />
        {!storeView && <QcSelect label="Loại kiểm tra trong lịch" value={kind as string} options={KIND_OPTIONS} onChange={(value) => update({ kind: value })} />}
      </div>
      <div className={isFullWidth ? '' : 'qc-schedule-split'} style={isFullWidth ? { display: 'flex', flexDirection: 'column', gap: 14 } : undefined}>
        <QcScheduleCalendarCard
          viewMode={viewMode}
          storeView={storeView}
          onChangeViewMode={(view) => update({ view, selected: '' })}
          cursor={cursor}
          monthCursor={monthCursor}
          calendarDays={calendarDays}
          weekDays={weekDays}
          todayStr={dayjs().format('YYYY-MM-DD')}
          selectedDate={selectedDate}
          byDate={byDate}
          stats={stats}
          onSelectDate={(selected) => update({ selected: selected ?? '' })}
          onSelectDay={setDate}
          onPrev={() => setDate(cursor.subtract(1, viewMode === 'day' || viewMode === 'week' ? viewMode : 'month'))}
          onNext={() => setDate(cursor.add(1, viewMode === 'day' || viewMode === 'week' ? viewMode : 'month'))}
          onToday={() => update({ view: 'day', date: '', selected: '' })}
        />

        {viewMode === 'kanban' ? (
          <QcScheduleKanbanView
            items={monthItems}
            canPerform={canPerform}
            onOpenInspection={open}
          />
        ) : (
        <div className="qc-surface-card">
          <div style={{ fontWeight: 700, fontSize: 15, color: '#0f172a', marginBottom: 12 }}>
            {viewMode === 'day'
              ? `Lịch ngày ${cursor.format('DD/MM/YYYY')} (${displayedItems.length})`
              : selectedDate
                ? `Chi tiết ngày ${dayjs(selectedDate).format('DD/MM/YYYY')} (${displayedItems.length})`
                : viewMode === 'week' ? `Lịch trong tuần (${displayedItems.length})`
                  : `Lịch tháng ${monthCursor.format('MM/YYYY')} (${displayedItems.length})`}
          </div>

          {displayedItems.length > 0 ? (
            <QcScheduleAgenda items={displayedItems} storeView={storeView} onOpenInspection={open} />
          ) : (
            <div className="qc-list-state qc-list-state--inline">
              <strong>{isLoading ? 'Đang tải lịch…' : isError ? 'Không tải được lịch công tác' : 'Không có lịch phù hợp trong khoảng này'}</strong>
              {isError && <button type="button" className="qc-plain-action" onClick={() => void refetch()}>Thử lại</button>}
              {!isLoading && !isError && (keyword || kind || stage) && <button type="button" className="qc-plain-action" onClick={reset}>Xóa bộ lọc</button>}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  )
}
