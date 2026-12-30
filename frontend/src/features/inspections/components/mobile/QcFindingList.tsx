import { CloseOutlined } from '@ant-design/icons'
import { Pagination } from 'antd'
import { lazy, Suspense, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { FindingFilterSheet, type FindingSubFilters } from './FindingFilterSheet'
import { byUrgency, STORE_FINDING_GROUPS, storeGroupOf, type StoreFindingGroup } from './findingGroups'
import { MobileFindingCard } from './MobileFindingCard'
import { QcListSearch } from './QcListSearch'
import { dueInfo } from './taskDue'
import { FilterChips } from '@/components/data-entry/FilterChips'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { useLinkedDetail } from '@/hooks/useLinkedDetail'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

type FindingTab = 'verify' | 'urgent' | 'pending' | 'overdue' | 'all' | StoreFindingGroup

interface Props {
  findings: FindingResponse[]
  loading?: boolean
  canRespond: boolean
  canRemediate: boolean
  canVerify: boolean
  /** Chia nhóm theo việc của Cửa hàng trưởng. */
  storeView?: boolean
  onAction: (finding: FindingResponse, action: FindingActionType) => void
  onRetry?: () => void
  loadMore?: () => void
  loadingMore?: boolean
}

const PAGE_SIZE = 12
const DEFAULT_SUB: FindingSubFilters = { risk: 'ALL', due: 'ALL', restaurantName: 'ALL' }
const OPEN_STATES = new Set(['OPEN', 'CONFIRMED', 'REMEDIATING'])
const WAITING_STATES = new Set(['APPEALED', 'APPEAL_MEETING', 'PENDING_VERIFICATION'])
const isOpen = (f: FindingResponse) => f.status !== 'CLOSED' && f.status !== 'DISMISSED'
const KSVH_TABS: readonly { key: FindingTab; label: string; empty?: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'urgent', label: 'Cần xử lý' },
  { key: 'pending', label: 'Đang chờ' },
  { key: 'overdue', label: 'Quá hạn', empty: 'Không có lỗi quá hạn' },
]
/** Người nghiệm thu: việc của chính mình đứng đầu, tách khỏi lỗi đang nằm ở cửa hàng. */
const VERIFIER_TABS: readonly { key: FindingTab; label: string; empty?: string }[] = [
  { key: 'verify', label: 'Cần nghiệm thu', empty: 'Không có lỗi nào chờ bạn nghiệm thu' },
  { key: 'urgent', label: 'Chờ cửa hàng', empty: 'Không có lỗi nào chờ cửa hàng' },
  { key: 'pending', label: 'Đang khiếu nại', empty: 'Không có lỗi nào đang khiếu nại' },
  { key: 'overdue', label: 'Quá hạn', empty: 'Không có lỗi quá hạn' },
  { key: 'all', label: 'Tất cả' },
]
const FindingDetailModal = lazy(() => import('../FindingDetailModal').then((m) => ({ default: m.FindingDetailModal })))

export function QcFindingList({ findings, loading, canRespond, canRemediate, canVerify, storeView = false, onAction, onRetry, loadMore, loadingMore }: Props) {
  const [params, setParams] = useSearchParams()
  const [keyword, setKeyword] = useState('')
  const [sub, setSub] = useState<FindingSubFilters>(DEFAULT_SUB)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [page, setPage] = useState(1)
  const [detailsId, setDetailsId] = useLinkedDetail('finding')
  const topRef = useRef<HTMLDivElement>(null)

  const update = (next: FindingSubFilters) => { setSub(next); setPage(1) }
  const setTab = (next: FindingTab) => setParams((prev) => {
    const query = new URLSearchParams(prev)
    query.set('group', next)
    return query
  }, { replace: true, flushSync: true })
  const reset = () => { update(DEFAULT_SUB); setKeyword(''); if (!storeView) setTab('all') }
  const restaurants = [...new Set(findings.flatMap((f) => f.restaurantName ? [f.restaurantName] : []))].sort((a, b) => a.localeCompare(b, 'vi'))
  const query = foldSearchText(keyword)
  const base = findings.filter((f) => {
    if (sub.risk !== 'ALL' && f.riskLevelCode !== sub.risk) return false
    if (sub.restaurantName !== 'ALL' && f.restaurantName !== sub.restaurantName) return false
    if (sub.due !== 'ALL') {
      if (!isOpen(f)) return false
      const { tone } = dueInfo(f.deadlineDate)
      if (sub.due === 'OVERDUE' ? tone !== 'overdue' : tone !== 'today' && tone !== 'soon') return false
    }
    return matchesSearch(query, String(f.id), `#${f.id}`, f.restaurantName, f.criterionName, f.criterionCode, f.inspectionCode, f.description)
  })
  const actionable = [...base].sort(byUrgency)
  const groups: Record<FindingTab, FindingResponse[]> = {
    respond: [], remediate: [], waiting: [], done: [],
    verify: actionable.filter((f) => f.status === 'PENDING_VERIFICATION'),
    urgent: actionable.filter((f) => OPEN_STATES.has(f.status)),
    pending: actionable.filter((f) => WAITING_STATES.has(f.status) && !(canVerify && f.status === 'PENDING_VERIFICATION')),
    overdue: actionable.filter((f) => isOpen(f) && dueInfo(f.deadlineDate).tone === 'overdue'),
    all: base,
  }
  if (storeView) for (const f of actionable) groups[storeGroupOf(f.status)].push(f)
  // Lỗi đã xong không còn hạn: xếp lỗi mới nhất trước.
  groups.done.sort((a, b) => b.id - a.id)
  const tabs: readonly { key: FindingTab; label: string; empty?: string }[] = storeView ? STORE_FINDING_GROUPS : canVerify ? VERIFIER_TABS : KSVH_TABS
  const tab = tabs.find(({ key }) => key === params.get('group'))?.key
    ?? (storeView ? STORE_FINDING_GROUPS.find(({ key }) => groups[key].length > 0)?.key ?? 'respond' : canVerify && groups.verify.length > 0 ? 'verify' : 'urgent')
  const displayed = groups[tab]
  const safePage = Math.min(page, Math.max(1, Math.ceil(displayed.length / PAGE_SIZE)))
  const paged = displayed.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)
  const tags = [
    ...(sub.risk !== 'ALL' ? [{ key: 'risk', label: `Mức ${sub.risk}` }] as const : []),
    ...(sub.due !== 'ALL' ? [{ key: 'due', label: sub.due === 'OVERDUE' ? 'Quá hạn' : 'Sắp hết hạn' }] as const : []),
    ...(sub.restaurantName !== 'ALL' ? [{ key: 'restaurantName', label: sub.restaurantName }] as const : []),
  ]

  return (
    <div ref={topRef} className="qc-results">
      <div className="qc-task-filter">
        <QcListSearch label="Tìm lỗi vi phạm" placeholder={storeView ? 'Tên lỗi, mã lỗi' : 'Nhà hàng, mã lỗi'} value={keyword}
          onChange={(value) => { setKeyword(value); setPage(1) }}
          filterCount={tags.length} onFilter={() => setSheetOpen(true)}
        />
        <FilterChips label="Trạng thái lỗi vi phạm" value={tab}
          options={tabs.map(({ key, label }) => ({ value: key, label, count: groups[key].length }))}
          onChange={(next) => { setTab(next); setPage(1) }} />
        {tags.length > 0 && (
          <div className="qc-active-filters" aria-label="Bộ lọc đang dùng">
            {tags.map(({ key, label }) => (
              <button key={key} type="button" className="qc-active-tag" aria-label={`Bỏ lọc ${label}`} onClick={() => update({ ...sub, [key]: 'ALL' })}>
                {label} <CloseOutlined aria-hidden="true" />
              </button>
            ))}
            <button type="button" className="qc-plain-action" onClick={reset}>Xóa tất cả</button>
          </div>
        )}
        <span className="qc-result-announcement" aria-live="polite">
          {loading ? 'Đang tải lỗi vi phạm…' : `${displayed.length} lỗi vi phạm${loadMore && (!storeView || tab === 'done') ? ' gần nhất' : ''}`}
        </span>
      </div>
      {paged.length > 0 && (
        <div className="qc-card-grid">
          {paged.map((f) => <MobileFindingCard key={f.id} finding={f} canRespond={canRespond} canRemediate={canRemediate}
            canVerify={canVerify} onAction={onAction} onOpenDetails={setDetailsId} />)}
        </div>
      )}
      {!loading && paged.length === 0 && (
        <div className="qc-list-state">
          <strong>{onRetry ? 'Không tải được lỗi vi phạm' : (!query && !tags.length && tabs.find(({ key }) => key === tab)?.empty) || 'Không có lỗi phù hợp'}</strong>
          {onRetry
            ? <button type="button" className="qc-plain-action" onClick={onRetry}>Thử lại</button>
            : (!storeView || query || tags.length > 0) && <button type="button" className="qc-plain-action" onClick={reset}>{storeView ? 'Xóa bộ lọc' : 'Xem tất cả lỗi'}</button>}
        </div>
      )}
      {displayed.length > PAGE_SIZE && (
        <div className="qc-task-pagination">
          <Pagination size="small" current={safePage} pageSize={PAGE_SIZE} total={displayed.length} showSizeChanger={false}
            onChange={(next) => { setPage(next); topRef.current?.scrollIntoView({ block: 'start' }) }} />
        </div>
      )}
      {loadMore && (!storeView || tab === 'done') && <button type="button" className="qc-load-more" onClick={loadMore} disabled={loadingMore}>
        {loadingMore ? 'Đang tải…' : 'Tải thêm lỗi cũ'}
      </button>}

      <FindingFilterSheet open={sheetOpen} value={sub} restaurants={restaurants} matchedCount={displayed.length}
        onChange={update} onReset={() => update(DEFAULT_SUB)} onClose={() => setSheetOpen(false)}
      />
      {detailsId != null && <Suspense fallback={null}>
        <FindingDetailModal open findingId={detailsId} onClose={() => setDetailsId(undefined)}
          onVerify={canVerify ? (f) => { setDetailsId(undefined); onAction(f, 'VERIFY') } : undefined} />
      </Suspense>}
    </div>
  )
}
