import { CloseOutlined, FilterOutlined, SearchOutlined } from '@ant-design/icons'
import { Pagination } from 'antd'
import { ErrorBlock } from 'antd-mobile'
import dayjs from 'dayjs'
import { useMemo, useRef, useState } from 'react'
import { FindingFilterSheet, type FindingSubFilters } from './FindingFilterSheet'
import { MobileFindingCard } from './MobileFindingCard'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type { FindingResponse } from '@/features/inspections/inspection.types'

type FindingTab = 'urgent' | 'pending' | 'all'

interface Props {
  findings: FindingResponse[]
  loading?: boolean
  canRespond: boolean
  canRemediate: boolean
  canVerify: boolean
  onAction: (finding: FindingResponse, action: FindingActionType) => void
}

const PAGE_SIZE = 12
const DEFAULT_SUB: FindingSubFilters = { risk: 'ALL', due: 'ALL', restaurantName: 'ALL' }

export function QcFindingList({ findings, loading, canRespond, canRemediate, canVerify, onAction }: Props) {
  const [tab, setTab] = useState<FindingTab>('urgent')
  const [keyword, setKeyword] = useState('')
  const [sub, setSub] = useState<FindingSubFilters>(DEFAULT_SUB)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [page, setPage] = useState(1)
  const topRef = useRef<HTMLDivElement>(null)

  const restaurants = useMemo(() => {
    const set = new Set<string>()
    for (const f of findings) {
      if (f.restaurantName) set.add(f.restaurantName)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'vi'))
  }, [findings])

  const baseFiltered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    const today = dayjs().startOf('day')
    return findings.filter((f) => {
      if (sub.risk !== 'ALL' && f.riskLevelCode !== sub.risk) return false
      if (sub.restaurantName !== 'ALL' && f.restaurantName !== sub.restaurantName) return false
      if (sub.due !== 'ALL') {
        const isOpen = f.status !== 'CLOSED' && f.status !== 'DISMISSED'
        if (!isOpen || !f.deadlineDate) return false
        const diff = today.diff(dayjs(f.deadlineDate), 'day')
        if (sub.due === 'OVERDUE' && diff <= 0) return false
        if (sub.due === 'SOON' && (diff > 0 || diff < -2)) return false
      }
      if (!kw) return true
      return (
        (f.restaurantName ?? '').toLowerCase().includes(kw) ||
        (f.criterionName ?? '').toLowerCase().includes(kw) ||
        (f.criterionCode ?? '').toLowerCase().includes(kw)
      )
    })
  }, [findings, sub, keyword])

  const urgentItems = useMemo(
    () =>
      baseFiltered.filter((f) =>
        canVerify
          ? f.status === 'PENDING_VERIFICATION' || f.status === 'OPEN' || f.status === 'CONFIRMED' || f.status === 'REMEDIATING'
          : f.status === 'OPEN' || f.status === 'CONFIRMED' || f.status === 'REMEDIATING',
      ),
    [baseFiltered, canVerify],
  )

  const pendingItems = useMemo(
    () =>
      baseFiltered.filter(
        (f) => f.status === 'APPEALED' || f.status === 'APPEAL_MEETING' || f.status === 'PENDING_VERIFICATION',
      ),
    [baseFiltered],
  )

  const displayed = tab === 'urgent' ? urgentItems : tab === 'pending' ? pendingItems : baseFiltered
  const totalPages = Math.max(1, Math.ceil(displayed.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = useMemo(() => displayed.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE), [displayed, safePage])

  const activeSubCount = (sub.risk !== 'ALL' ? 1 : 0) + (sub.due !== 'ALL' ? 1 : 0) + (sub.restaurantName !== 'ALL' ? 1 : 0)

  return (
    <div ref={topRef} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="qc-task-filter">
        <div className="qc-task-search-row">
          <label className="qc-task-search" style={{ flex: 1 }}>
            <SearchOutlined className="qc-task-search__icon" />
            <input
              type="search"
              value={keyword}
              onChange={(e) => {
                setKeyword(e.target.value)
                setPage(1)
              }}
              placeholder="Tìm nhà hàng, tiêu chí, mã lỗi..."
              aria-label="Tìm lỗi vi phạm"
            />
          </label>
          <button
            type="button"
            className={activeSubCount > 0 ? 'qc-filter-trigger qc-filter-trigger--active' : 'qc-filter-trigger'}
            onClick={() => setSheetOpen(true)}
          >
            <FilterOutlined />
            <span>Bộ lọc</span>
            {activeSubCount > 0 && <span className="qc-filter-trigger__badge">{activeSubCount}</span>}
          </button>
        </div>

        {activeSubCount > 0 && (
          <div className="qc-active-filters">
            {sub.risk !== 'ALL' && (
              <button type="button" className="qc-active-tag" onClick={() => { setSub((s) => ({ ...s, risk: 'ALL' })); setPage(1) }}>
                Mức {sub.risk} <CloseOutlined style={{ fontSize: 10 }} />
              </button>
            )}
            {sub.due !== 'ALL' && (
              <button type="button" className="qc-active-tag" onClick={() => { setSub((s) => ({ ...s, due: 'ALL' })); setPage(1) }}>
                {sub.due === 'OVERDUE' ? 'Quá hạn' : 'Sắp hết hạn'} <CloseOutlined style={{ fontSize: 10 }} />
              </button>
            )}
            {sub.restaurantName !== 'ALL' && (
              <button type="button" className="qc-active-tag" onClick={() => { setSub((s) => ({ ...s, restaurantName: 'ALL' })); setPage(1) }}>
                {sub.restaurantName} <CloseOutlined style={{ fontSize: 10 }} />
              </button>
            )}
          </div>
        )}

        <div className="qc-task-chips" role="tablist" aria-label="Lọc lỗi vi phạm">
          {(
            [
              { key: 'urgent', label: 'Cần xử lý', count: urgentItems.length, tone: urgentItems.length > 0 ? 'alert' : 'default' },
              { key: 'pending', label: 'Chờ kết quả', count: pendingItems.length, tone: 'warn' },
              { key: 'all', label: 'Tất cả', count: baseFiltered.length, tone: 'default' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.key}
              type="button"
              role="tab"
              aria-selected={tab === opt.key}
              className={[
                'qc-task-chip',
                tab === opt.key ? 'qc-task-chip--active' : '',
                opt.tone === 'alert' ? 'qc-task-chip--alert' : '',
                opt.tone === 'warn' ? 'qc-task-chip--warn' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              onClick={() => {
                setTab(opt.key)
                setPage(1)
              }}
            >
              <span>{opt.label}</span>
              <span className="qc-task-chip__count">{opt.count}</span>
            </button>
          ))}
        </div>
      </div>

      {paged.length > 0 ? (
        <>
          <div className="qc-card-grid">
            {paged.map((f) => (
              <MobileFindingCard
                key={f.id}
                finding={f}
                canRespond={canRespond}
                canRemediate={canRemediate}
                canVerify={canVerify}
                onAction={onAction}
              />
            ))}
          </div>

          {displayed.length > PAGE_SIZE && (
            <div className="qc-task-pagination">
              <span className="qc-task-pagination__info">
                Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, displayed.length)} / {displayed.length} lỗi
              </span>
              <Pagination
                size="small"
                current={safePage}
                pageSize={PAGE_SIZE}
                total={displayed.length}
                showSizeChanger={false}
                onChange={(next) => {
                  setPage(next)
                  topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
              />
            </div>
          )}
        </>
      ) : (
        !loading && (
          <div className="qc-surface-card" style={{ padding: '28px 16px' }}>
            <ErrorBlock
              status="empty"
              style={{ '--image-height': '72px' }}
              title={tab === 'urgent' ? 'Không có lỗi nào cần xử lý gấp' : 'Không tìm thấy lỗi vi phạm phù hợp'}
              description={activeSubCount > 0 || keyword.trim() ? 'Thử thay đổi bộ lọc hoặc từ khoá tìm kiếm.' : 'Các lỗi vi phạm mới sẽ tự động hiển thị tại đây.'}
            />
          </div>
        )
      )}

      <FindingFilterSheet
        open={sheetOpen}
        value={sub}
        restaurants={restaurants}
        matchedCount={displayed.length}
        onChange={(next) => {
          setSub(next)
          setPage(1)
        }}
        onReset={() => {
          setSub(DEFAULT_SUB)
          setPage(1)
        }}
        onClose={() => setSheetOpen(false)}
      />
    </div>
  )
}
