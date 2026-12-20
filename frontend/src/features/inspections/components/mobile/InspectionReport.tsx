import { LeftOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { ErrorState } from '@/components/feedback/ErrorState'
import { FilterChips } from '@/components/data-entry/FilterChips'
import { useAcknowledgeInspection } from '@/features/inspections/hooks/useAcknowledgeInspection'
import type { InspectionItemResponse, InspectionResponse, ItemResult } from '@/features/inspections/inspection.types'
import { foldSearchText, matchesSearch } from '@/utils/search-text'
import { ExecutionPriorFindingsBanner } from './ExecutionPriorFindingsBanner'
import { QcListSearch } from './QcListSearch'
import { ReportCriterionRow } from './ReportCriterionRow'
import { ReportSummaryCard } from './ReportSummaryCard'

type ResultFilter = 'ALL' | ItemResult

const FILTERS: readonly { value: ResultFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'FAIL', label: 'Không đạt' },
  { value: 'PASS', label: 'Đạt' },
  { value: 'NA', label: 'N/A' },
  { value: 'UNRATED', label: 'Chưa chấm' },
]
/** Ít tiêu chí hơn mức này thì nhìn là thấy hết, không cần ô tìm. */
const SEARCH_FROM = 8

interface Props {
  inspection: InspectionResponse
  items?: InspectionItemResponse[]
  loading: boolean
  /** Cửa hàng trưởng xem biên bản của nhà hàng mình. */
  storeView: boolean
  onBack: () => void
  onRetry: () => void
}

/** Trang đọc biên bản: tóm tắt kết quả bên trái (dính khi cuộn trên màn rộng), các tiêu chí bên phải. */
export function InspectionReport({ inspection, items, loading, storeView, onBack, onRetry }: Props) {
  const { confirmRead, isPending } = useAcknowledgeInspection()
  const [filter, setFilter] = useState<ResultFilter>('ALL')
  const [keyword, setKeyword] = useState('')
  const canAcknowledge = storeView && inspection.status === 'AWAITING_ACK'

  const rows = (items ?? []).map((item, index) => ({ item, index: index + 1 }))
  const query = foldSearchText(keyword)
  const groups = new Map<string, typeof rows>()
  for (const row of rows) {
    if (filter !== 'ALL' && row.item.result !== filter) continue
    if (!matchesSearch(query, row.item.criterionName, row.item.criterionCode, row.item.groupName)) continue
    const name = row.item.groupName || 'Khác'
    groups.set(name, [...(groups.get(name) ?? []), row])
  }
  const options = FILTERS.map((option) => ({
    ...option, count: option.value === 'ALL' ? rows.length : rows.filter(({ item }) => item.result === option.value).length,
  })).filter(({ value, count }) => value === 'ALL' || count > 0)

  return (
    <div className={canAcknowledge ? 'qc-shell__container qc-workbench qc-report qc-report--ack' : 'qc-shell__container qc-workbench qc-report'}>
      <header className="qc-report__head">
        <button type="button" className="qc-report__back" aria-label="Quay lại danh sách" onClick={onBack}>
          <LeftOutlined aria-hidden="true" />
        </button>
        <div className="qc-page-heading">
          <h1>Biên bản kiểm tra</h1>
          <p>{inspection.code}</p>
        </div>
      </header>

      <div className="qc-report__layout">
        <aside className="qc-report__aside">
          <ReportSummaryCard inspection={inspection} items={items} showInspector={!storeView} />
          {canAcknowledge && (
            <div className="qc-report__ack">
              <button type="button" disabled={isPending} onClick={() => void confirmRead(inspection)}>Xác nhận đã xem</button>
            </div>
          )}
          <ExecutionPriorFindingsBanner restaurantId={inspection.restaurantId} currentInspectionId={inspection.id} defaultExpanded />
        </aside>

        <div className="qc-report__main">
          {rows.length > 0 && (
            <div className="qc-task-filter">
              {rows.length >= SEARCH_FROM && <QcListSearch label="Tìm tiêu chí trong biên bản" placeholder="Tìm tiêu chí" value={keyword} onChange={setKeyword} />}
              <FilterChips label="Lọc theo kết quả" value={filter} options={options} onChange={setFilter} />
            </div>
          )}
          {[...groups].map(([name, entries]) => (
            <section key={name} className="qc-widget qc-report__group">
              <h2>{name}</h2>
              <ol>{entries.map(({ item, index }) => <ReportCriterionRow key={item.id} item={item} index={index} />)}</ol>
            </section>
          ))}
          {groups.size === 0 && (!items && !loading
            ? <ErrorState title="Không tải được tiêu chí kiểm tra" onRetry={onRetry} />
            : (
              <div className="qc-list-state" role="status">
                <strong>{loading ? 'Đang tải biên bản…' : rows.length === 0 ? 'Biên bản này chưa có chi tiết tiêu chí' : 'Không có tiêu chí phù hợp'}</strong>
                {rows.length > 0 && <button type="button" className="qc-plain-action" onClick={() => { setFilter('ALL'); setKeyword('') }}>Xem tất cả tiêu chí</button>}
              </div>
            ))}
        </div>
      </div>
    </div>
  )
}
