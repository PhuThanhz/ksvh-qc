import { Pagination } from 'antd'
import { useRef } from 'react'
import { useSearchParams } from 'react-router'
import { QcInspectionCard } from './QcInspectionCard'
import { QcListSearch } from './QcListSearch'
import { QcSelect } from './QcSelect'
import { EMPTY_TASK_DETAILS, filterTaskDetails } from './taskFilters'
import { FilterChips } from '@/components/data-entry/FilterChips'
import { useAcknowledgeInspection } from '@/features/inspections/hooks/useAcknowledgeInspection'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

const PAGE_SIZE = 12
const GROUPS = [
  { value: 'all', label: 'Tất cả', statuses: ['AWAITING_ACK', 'SUBMITTED', 'COMPLETED'] },
  { value: 'ack', label: 'Chờ xác nhận', statuses: ['AWAITING_ACK'] },
  { value: 'open', label: 'Đang xử lý lỗi', statuses: ['SUBMITTED'] },
  { value: 'completed', label: 'Hoàn thành', statuses: ['COMPLETED'] },
] as const satisfies readonly { value: string; label: string; statuses: readonly InspectionResponse['status'][] }[]

const inGroup = (i: InspectionResponse, statuses: readonly InspectionResponse['status'][]) => statuses.includes(i.status)

interface Props {
  /** Biên bản chờ xác nhận được tải riêng nên luôn đủ, kể cả khi đã cũ. */
  awaiting: InspectionResponse[]
  history: InspectionResponse[]
  loading: boolean
  onRetry?: () => void
  loadMore?: () => void
  loadingMore?: boolean
}

/** Biên bản đã chấm xong của nhà hàng; phiếu chờ Cửa hàng trưởng xác nhận luôn nằm trên. */
export function StoreReportList({ awaiting, history, loading, onRetry, loadMore, loadingMore }: Props) {
  const [params, setParams] = useSearchParams()
  const { confirmRead, isPending } = useAcknowledgeInspection()
  const topRef = useRef<HTMLDivElement>(null)
  const keyword = params.get('q') ?? ''
  const restaurant = params.get('restaurant') ?? ''
  const group = GROUPS.find(({ value }) => value === params.get('task')) ?? GROUPS[0]
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '', 10) || 1)

  const update = (changes: Record<string, string>) => setParams((prev) => {
    const next = new URLSearchParams(prev)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next
  }, { replace: true, flushSync: true })

  const items = [...new Map([...awaiting, ...history].map((i) => [i.id, i])).values()].filter((i) => inGroup(i, GROUPS[0].statuses))
  const restaurants = [...new Map(items.flatMap((i) => i.restaurantName ? [[String(i.restaurantId), i.restaurantName] as const] : []))]
    .map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, 'vi'))
  const base = filterTaskDetails(items, { ...EMPTY_TASK_DETAILS, restaurant }, keyword)
  const filtered = base.filter((i) => inGroup(i, group.statuses)).sort((a, b) =>
    Number(b.status === 'AWAITING_ACK') - Number(a.status === 'AWAITING_ACK') || (b.submittedAt ?? '').localeCompare(a.submittedAt ?? ''))
  const safePage = Math.min(page, Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)))
  const filtering = Boolean(keyword || restaurant || group.value !== 'all')

  return (
    <div className="qc-results" ref={topRef}>
      <div className="qc-task-filter">
        <div className="qc-filter-row">
          <QcListSearch label="Tìm biên bản" placeholder="Tìm biên bản" value={keyword} onChange={(q) => update({ q })} />
          {restaurants.length > 1 && <QcSelect searchable label="Nhà hàng" value={restaurant}
            options={[{ value: '', label: 'Mọi nhà hàng' }, ...restaurants]} onChange={(value) => update({ restaurant: value })} />}
        </div>
        <FilterChips label="Trạng thái biên bản" value={group.value}
          options={GROUPS.map(({ value, label, statuses }) => ({ value, label, count: base.filter((i) => inGroup(i, statuses)).length }))}
          onChange={(task) => update({ task: task === 'all' ? '' : task })} />
        <span className="qc-result-announcement" aria-live="polite">
          {loading ? 'Đang tải biên bản…' : `${filtered.length} biên bản${loadMore ? ' gần nhất' : ''}`}
        </span>
      </div>
      {filtered.length > 0 && (
        <div className="qc-card-grid">
          {filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE).map((i) => (
            <QcInspectionCard key={i.id} inspection={i} canPerform={false} store={{ onAcknowledge: () => void confirmRead(i), pending: isPending }} />
          ))}
        </div>
      )}
      {!loading && (filtered.length === 0 || onRetry) && (
        <div className="qc-list-state">
          <strong>{onRetry ? 'Không tải được đầy đủ biên bản' : filtering ? 'Không có biên bản phù hợp' : 'Chưa có biên bản nào'}</strong>
          {onRetry
            ? <button type="button" className="qc-plain-action" onClick={onRetry}>Thử lại</button>
            : filtering && <button type="button" className="qc-plain-action" onClick={() => update({ q: '', restaurant: '', task: '' })}>Xem tất cả biên bản</button>}
        </div>
      )}
      {filtered.length > PAGE_SIZE && (
        <div className="qc-task-pagination">
          <Pagination size="small" current={safePage} pageSize={PAGE_SIZE} total={filtered.length} showSizeChanger={false}
            onChange={(next) => { update({ page: String(next) }); topRef.current?.scrollIntoView({ block: 'start' }) }} />
        </div>
      )}
      {loadMore && <button type="button" className="qc-load-more" onClick={loadMore} disabled={loadingMore}>
        {loadingMore ? 'Đang tải…' : 'Tải thêm biên bản cũ'}
      </button>}
    </div>
  )
}
