import { CloseOutlined } from '@ant-design/icons'
import { Pagination } from 'antd'
import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { QcInspectionCard } from './QcInspectionCard'
import { QcListSearch } from './QcListSearch'
import { QcSelect } from './QcSelect'
import { TaskFilterSheet } from './TaskFilterSheet'
import {
  EMPTY_TASK_DETAILS, TASK_DUE_OPTIONS, TASK_FILTER_OPTIONS, TASK_KIND_OPTIONS, TASK_MODE_OPTIONS,
  filterTaskDetails, matchesFilter, sortByPriority, taskMonth, type TaskDetails, type TaskFilter,
} from './taskFilters'
import { FilterChips } from '@/components/data-entry/FilterChips'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

interface Props {
  tasks?: InspectionResponse[]
  history?: InspectionResponse[]
  loading?: boolean
  canPerform?: boolean
  onRetry?: () => void
  loadMore?: () => void
  loadingMore?: boolean
}

const PAGE_SIZE = 12
const SORT_OPTIONS = [{ value: 'priority', label: 'Ưu tiên' }, { value: 'recent', label: 'Mới nhất' }] as const
const DETAIL_KEYS = Object.keys(EMPTY_TASK_DETAILS) as (keyof TaskDetails)[]
const EMPLOYEE_TABS: TaskFilter[] = ['all', 'receive', 'accepted', 'in_progress']
const OTHER_TABS: TaskFilter[] = ['all', 'assigned', 'awaiting', 'completed']
const EMPTY_TEXT: Partial<Record<TaskFilter, string>> = {
  receive: 'Bạn chưa có phiếu mới cần nhận.',
  accepted: 'Bạn chưa có phiếu đã nhận đang chờ bắt đầu.',
  in_progress: 'Bạn chưa có phiếu đang chấm.',
  overdue: 'Bạn chưa có phiếu quá hạn.',
}

export function InspectionTaskList({ tasks, history, loading, canPerform = true, onRetry, loadMore, loadingMore }: Props) {
  const [params, setParams] = useSearchParams()
  const [sheetOpen, setSheetOpen] = useState(false)
  const listTopRef = useRef<HTMLDivElement>(null)
  const keyword = params.get('q') ?? ''
  const details: TaskDetails = {
    kind: params.get('kind') ?? '',
    mode: params.get('mode') ?? '',
    due: params.get('due') ?? '',
    restaurant: params.get('restaurant') ?? '',
    month: params.get('month') ?? '',
  }
  const sort = params.get('sort') === 'recent' ? 'recent' : 'priority'
  const statuses = TASK_FILTER_OPTIONS.filter(({ key }) =>
    canPerform ? key !== 'assigned' : key !== 'receive' && key !== 'accepted',
  )
  const status = statuses.find(({ key }) => key === params.get('task'))?.key ?? 'all'
  const tabKeys = canPerform ? EMPLOYEE_TABS : OTHER_TABS
  const tabs = tabKeys.flatMap((key) => statuses.filter((option) => option.key === key))
  const extraStatus = !tabKeys.includes(status) ? statuses.find(({ key }) => key === status) : undefined
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1)

  const update = (changes: Record<string, string>) => {
    setParams((prev) => {
      const next = new URLSearchParams(prev)
      for (const [key, value] of Object.entries({ page: '', ...changes })) {
        if (value) next.set(key, value)
        else next.delete(key)
      }
      return next
    }, { replace: true, flushSync: true })
  }

  const items = useMemo(() => {
    const map = new Map<number, InspectionResponse>()
    for (const item of history ?? []) map.set(item.id, item)
    for (const item of tasks ?? []) map.set(item.id, item)
    return Array.from(map.values())
  }, [tasks, history])

  const restaurants = Array.from(new Map(items.flatMap((i) => i.restaurantName ? [[String(i.restaurantId), i.restaurantName] as const] : [])))
    .sort(([, a], [, b]) => a.localeCompare(b, 'vi'))
    .map(([value, label]) => ({ value, label }))
  const months = [...new Set(items.map(taskMonth))].filter((value) => /^\d{4}-\d{2}$/.test(value)).sort().reverse()
    .map((value) => ({ value, label: value.split('-').reverse().join('/') }))
  const labels = { kind: TASK_KIND_OPTIONS, mode: TASK_MODE_OPTIONS, due: TASK_DUE_OPTIONS, restaurant: restaurants, month: months }
  const activeDetails = DETAIL_KEYS.filter((key) => details[key])
  const activeCount = activeDetails.length + Number(Boolean(extraStatus))
  const hasFilters = Boolean(keyword || status !== 'all' || activeDetails.length)
  const reset = () => update({ ...EMPTY_TASK_DETAILS, q: '', task: '' })

  const base = filterTaskDetails(items, details, keyword)
  const counts = Object.fromEntries(tabs.map(({ key }) => [key, base.filter((i) => matchesFilter(i, key)).length])) as Partial<Record<TaskFilter, number>>
  const matching = base.filter((i) => matchesFilter(i, status))
  const filtered = sort === 'recent'
    ? matching.sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '') || b.id - a.id)
    : sortByPriority(matching)
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="qc-results" ref={listTopRef}>
      <div className="qc-task-filter">
        <QcListSearch
          label="Tìm phiếu" placeholder="Mã phiếu, cơ sở"
          value={keyword} onChange={(q) => update({ q })} filterCount={activeCount} onFilter={() => setSheetOpen(true)}
        />
        {activeCount > 0 && (
          <div className="qc-active-filters" aria-label="Bộ lọc đang dùng">
            {extraStatus && <FilterTag label={extraStatus.label} onRemove={() => update({ task: '' })} />}
            {activeDetails.map((key) => (
              <FilterTag key={key} label={labels[key].find(({ value }) => value === details[key])?.label ?? details[key]} onRemove={() => update({ [key]: '' })} />
            ))}
            <button type="button" className="qc-plain-action" onClick={reset}>Xóa tất cả</button>
          </div>
        )}
        <FilterChips label="Trạng thái công việc" value={status}
          options={tabs.map(({ key, label }) => ({ value: key, label, count: counts[key] ?? 0 }))}
          onChange={(task) => update({ task: task === 'all' ? '' : task })} />
      </div>
      <div className="qc-results-bar">
        <span aria-live="polite">{loading ? 'Đang tải phiếu…' : `${filtered.length} phiếu${loadMore ? ' trong dữ liệu đã tải' : ''}`}</span>
        <QcSelect plain label="Sắp xếp phiếu" value={sort} options={SORT_OPTIONS} onChange={(next) => update({ sort: next === 'recent' ? 'recent' : '' })} />
      </div>

      {paged.length > 0 && (
        <div className="qc-card-grid">
          {paged.map((i) => <QcInspectionCard key={i.id} inspection={i} canPerform={canPerform} />)}
        </div>
      )}
      {!loading && paged.length === 0 && (
        <div className="qc-list-state">
          <strong>{onRetry ? 'Không tải được danh sách phiếu' : EMPTY_TEXT[status] && !keyword && activeDetails.length === 0 ? EMPTY_TEXT[status] : 'Không tìm thấy phiếu phù hợp'}</strong>
          {onRetry
            ? <button type="button" className="qc-plain-action" onClick={onRetry}>Thử lại</button>
            : hasFilters && <button type="button" className="qc-plain-action" onClick={reset}>Xem tất cả phiếu</button>}
        </div>
      )}

      {onRetry && paged.length > 0 && (
        <div className="qc-list-state">
          <span>Danh sách có thể chưa đầy đủ.</span>
          <button type="button" className="qc-plain-action" onClick={onRetry}>Tải lại</button>
        </div>
      )}
      {filtered.length > PAGE_SIZE && (
        <div className="qc-task-pagination">
          <Pagination size="small" current={safePage} pageSize={PAGE_SIZE} total={filtered.length} showSizeChanger={false}
            onChange={(next) => {
              update({ page: String(next) })
              listTopRef.current?.scrollIntoView({ block: 'start' })
            }}
          />
        </div>
      )}
      {loadMore && (
        <button type="button" className="qc-load-more" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? 'Đang tải…' : 'Tải thêm phiếu cũ'}
        </button>
      )}
      {sheetOpen && <TaskFilterSheet
        details={details} status={status} statuses={statuses} restaurants={restaurants} months={months}
        countMatches={(draft, nextStatus) => filterTaskDetails(items, draft, keyword).filter((i) => matchesFilter(i, nextStatus)).length}
        onApply={(draft, nextStatus) => {
          update({ ...draft, task: nextStatus === 'all' ? '' : nextStatus })
          setSheetOpen(false)
        }}
        onClose={() => setSheetOpen(false)}
      />}
    </div>
  )
}

function FilterTag({ label, onRemove }: { label: string; onRemove: () => void }) {
  return <button type="button" className="qc-active-tag" aria-label={`Bỏ lọc ${label}`} onClick={onRemove}>
    {label} <CloseOutlined aria-hidden="true" />
  </button>
}
