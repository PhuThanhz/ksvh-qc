import { RightOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { QcInspectionCard } from './QcInspectionCard'
import { QcListSearch } from './QcListSearch'
import { QcOverviewHero } from './QcOverviewHero'
import { QcSelect } from './QcSelect'
import { EMPTY_TASK_DETAILS, filterTaskDetails, isAwaitingAcceptance, sortByPriority } from './taskFilters'
import { cleanDisplayName } from '@/utils/greeting'

const PAGE_SIZE = 4

const STAGES = [
  { key: 'receive', label: 'Cần nhận', title: 'Phiếu chờ nhận', empty: 'Bạn chưa có phiếu chờ nhận.' },
  { key: 'working', label: 'Đang làm', title: 'Việc đang thực hiện', empty: 'Bạn chưa có phiếu đang thực hiện.' },
  { key: 'done', label: 'Đã làm', title: 'Đã nộp hôm nay', empty: 'Bạn chưa nộp phiếu nào hôm nay.' },
] as const

const DUE_OPTIONS = [
  { value: '', label: 'Mọi hạn chấm' },
  { value: 'today', label: 'Đến hạn hôm nay' },
  { value: 'overdue', label: 'Quá hạn' },
  { value: 'soon', label: 'Trong 3 ngày tới' },
]

/** Câu tóm tắt trong lời chào, ưu tiên việc cần làm trước. Chưa tải xong thì không nói gì. */
function dayMessage(receive?: number, working?: number, done?: number): string | undefined {
  if (receive === undefined || working === undefined) return undefined
  if (receive > 0 && working > 0) return `Bạn có ${receive} phiếu chờ nhận và ${working} phiếu đang làm.`
  if (receive > 0) return `Bạn có ${receive} phiếu mới đang chờ nhận.`
  if (working > 0) return `Bạn còn ${working} phiếu cần hoàn thành.`
  return done ? `Bạn đã nộp ${done} phiếu hôm nay. Cảm ơn bạn!` : 'Hiện chưa có việc mới. Chúc bạn một ngày tốt lành!'
}

type Stage = typeof STAGES[number]['key']

interface Props {
  fullName?: string
  roleTitle: string
  tasks: InspectionResponse[] | undefined
  submissions: InspectionResponse[] | undefined
  tasksError: boolean
  submissionsError: boolean
  onRetryTasks: () => void
  onRetrySubmissions: () => void
}

export function QcTodayWork({ fullName, roleTitle, tasks, submissions, tasksError, submissionsError, onRetryTasks, onRetrySubmissions }: Props) {
  const [params, setParams] = useSearchParams()
  const [limit, setLimit] = useState(PAGE_SIZE)
  const lists = {
    receive: tasks?.filter(isAwaitingAcceptance),
    working: tasks?.filter((task) => !isAwaitingAcceptance(task)),
    done: submissions,
  }
  const defaultStage: Stage = lists.receive?.length ? 'receive' : lists.working?.length ? 'working' : lists.done?.length ? 'done' : 'receive'
  const stage = STAGES.find(({ key }) => key === params.get('work')) ?? STAGES.find(({ key }) => key === defaultStage)!
  const keyword = params.get('q') ?? ''
  const due = stage.key === 'done' ? '' : params.get('due') ?? ''
  const items = lists[stage.key]
  const error = stage.key === 'done' ? submissionsError : tasksError
  const matching = filterTaskDetails(items ?? [], { ...EMPTY_TASK_DETAILS, due }, keyword)
  const shown = stage.key === 'done' ? matching : sortByPriority(matching)

  // Ít phiếu thì nhìn là thấy hết, không cần thêm khung tìm kiếm.
  const showFilters = (items?.length ?? 0) > PAGE_SIZE || Boolean(keyword || due)

  const update = (values: Record<string, string>) => {
    setLimit(PAGE_SIZE)
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries(values)) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      return next
    }, { replace: true, flushSync: true })
  }

  return (
    <section className="qc-today" aria-label="Công việc hôm nay">
      <QcOverviewHero fullName={cleanDisplayName(fullName)} roleTitle={roleTitle}
        message={dayMessage(lists.receive?.length, lists.working?.length, lists.done?.length)} />

      <div className="qc-widget qc-today__stages" role="tablist" aria-label="Tiến độ công việc hôm nay">
        {STAGES.map(({ key, label }) => (
          <button
            key={key}
            className="qc-today-stage"
            type="button"
            role="tab"
            aria-selected={stage.key === key}
            onClick={() => update({ work: key, due: '' })}
          >
            <span>{label}</span>
            <strong>{lists[key]?.length ?? '—'}</strong>
          </button>
        ))}
      </div>

      <section className="qc-today__queue" aria-labelledby="qc-today-queue-title">
        <div className="qc-section-header">
          <h2 id="qc-today-queue-title" className="qc-section-header__title">{stage.title}</h2>
          <Link className="qc-see-all" to="/qc?tab=tasks">Tất cả phiếu <RightOutlined aria-hidden="true" style={{ fontSize: 10 }} /></Link>
        </div>
        {showFilters && (
          <div className="qc-controls qc-filter-row">
            <QcListSearch label="Tìm việc hôm nay" placeholder="Tìm phiếu" value={keyword} onChange={(q) => update({ q })} />
            {stage.key !== 'done' && <QcSelect label="Lọc công việc theo hạn" value={due} options={DUE_OPTIONS} onChange={(value) => update({ due: value })} />}
          </div>
        )}

        {shown.length > 0 && <div className="qc-card-grid">{shown.slice(0, limit).map((item) => (
          <QcInspectionCard key={item.id} inspection={item} showSubmissionTime={stage.key === 'done'} />
        ))}</div>}
        {shown.length === 0 && (
          <div className="qc-list-state" role="status">
            <strong>{error ? 'Không tải được công việc' : !items ? 'Đang tải công việc…' : keyword || due ? 'Không có phiếu khớp bộ lọc' : stage.empty}</strong>
            {error
              ? <button type="button" className="qc-plain-action" onClick={stage.key === 'done' ? onRetrySubmissions : onRetryTasks}>Thử lại</button>
              : (keyword || due) && <button type="button" className="qc-plain-action" onClick={() => update({ q: '', due: '' })}>Xóa bộ lọc</button>}
          </div>
        )}
        {shown.length > limit && (
          <button type="button" className="qc-load-more" onClick={() => setLimit((n) => n + PAGE_SIZE)}>Xem thêm ({shown.length - limit})</button>
        )}
      </section>
    </section>
  )
}
