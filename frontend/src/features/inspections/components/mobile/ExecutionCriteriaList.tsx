import { CloseCircleFilled, SearchOutlined } from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { InspectionCriterionCard, type CriterionRating } from '@/features/inspections/components/InspectionCriterionCard'
import { ExecutionCriteriaGroup } from '@/features/inspections/components/mobile/ExecutionCriteriaGroup'
import { criterionAnchorId } from '@/features/inspections/components/mobile/ExecutionValidation'
import type { InspectionItemResponse, ItemResult } from '@/features/inspections/inspection.types'

type FilterMode = 'all' | 'unrated' | 'fail'

/** Yêu cầu cuộn tới một tiêu chí (nonce đổi mỗi lần bấm Gửi để cuộn lại dù cùng tiêu chí). */
export interface CriterionFocusRequest {
  criterionId: number
  groupName: string
  result: ItemResult
  nonce: number
}

interface Props {
  items?: InspectionItemResponse[]
  insId: number
  inspectorName?: string
  restaurantName?: string
  gpsCoords?: string
  readOnly: boolean
  highlightId?: number | null
  focusRequest?: CriterionFocusRequest | null
  getRating: (item: InspectionItemResponse) => CriterionRating
  onSetResult: (criterionId: number, result: ItemResult) => void
  onSetComment: (criterionId: number, comment: string) => void
  onSetEvidence: (criterionId: number, urls: string) => void
  onQuickPassGroup?: (groupName: string, criterionIds: number[]) => void
}

const normalizeVi = (text: string) =>
  text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase()

const matchesFilter = (mode: FilterMode, result: ItemResult) =>
  mode === 'all' || (mode === 'unrated' ? result === 'UNRATED' : result === 'FAIL')

export function ExecutionCriteriaList({
  items = [],
  insId,
  inspectorName,
  restaurantName,
  gpsCoords,
  readOnly,
  highlightId,
  focusRequest,
  getRating,
  onSetResult,
  onSetComment,
  onSetEvidence,
  onQuickPassGroup,
}: Props) {
  const [filterMode, setFilterMode] = useState<FilterMode>('all')
  const [searchText, setSearchText] = useState('')
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set())

  // Bấm Gửi mà còn thiếu: mở nhóm chứa tiêu chí và bỏ lọc nếu tiêu chí đang bị ẩn
  // (điều chỉnh state ngay khi render theo nonce mới), sau đó effect cuộn tới thẻ.
  const [handledNonce, setHandledNonce] = useState<number | null>(null)
  if (focusRequest && focusRequest.nonce !== handledNonce) {
    setHandledNonce(focusRequest.nonce)
    if (collapsed.has(focusRequest.groupName)) {
      const next = new Set(collapsed)
      next.delete(focusRequest.groupName)
      setCollapsed(next)
    }
    if (!matchesFilter(filterMode, focusRequest.result)) setFilterMode('all')
    if (searchText) setSearchText('')
  }

  useEffect(() => {
    if (!focusRequest) return
    const timer = window.setTimeout(() => {
      document
        .getElementById(criterionAnchorId(focusRequest.criterionId))
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 60)
    return () => window.clearTimeout(timer)
  }, [focusRequest])

  // Gom theo nhóm tiêu chí, giữ thứ tự xuất hiện; đánh số theo thứ tự gốc của phiếu.
  const groups = new Map<string, { item: InspectionItemResponse; index: number; rating: CriterionRating }[]>()
  items.forEach((item, idx) => {
    const key = item.groupName || 'Khác'
    const list = groups.get(key) ?? []
    list.push({ item, index: idx + 1, rating: getRating(item) })
    groups.set(key, list)
  })

  const ratedTotal = items.filter((it) => getRating(it).result !== 'UNRATED').length
  const failTotal = items.filter((it) => getRating(it).result === 'FAIL').length
  const filters: { value: FilterMode; label: string }[] = [
    { value: 'all', label: `Tất cả ${items.length}` },
    { value: 'unrated', label: `Chưa chấm ${items.length - ratedTotal}` },
    { value: 'fail', label: `Lỗi ${failTotal}` },
  ]

  const toggleGroup = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })

  const groupEntries = [...groups.entries()]
  const normalizedQuery = normalizeVi(searchText.trim())
  const matchesSearch = (item: InspectionItemResponse) => {
    if (!normalizedQuery) return true
    return (
      normalizeVi(item.criterionName).includes(normalizedQuery) ||
      normalizeVi(item.criterionCode || '').includes(normalizedQuery) ||
      normalizeVi(item.groupName || '').includes(normalizedQuery)
    )
  }

  const jumpToGroup = (name: string, idx: number) => {
    if (collapsed.has(name)) {
      setCollapsed((prev) => {
        const next = new Set(prev)
        next.delete(name)
        return next
      })
    }
    if (filterMode !== 'all') setFilterMode('all')
    window.setTimeout(() => {
      document.getElementById(`qc-exec-group-${idx}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 40)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {((!readOnly && items.length > 5) || groupEntries.length >= 2) && (
        <div className="qc-task-filter qc-task-filter--compact" style={{ marginBottom: 4 }}>
          {items.length > 5 && (
            <div className="qc-exec-search">
              <SearchOutlined className="qc-exec-search__icon" />
              <input
                type="search"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="Tìm nhanh tiêu chí theo tên hoặc mã..."
                className="qc-exec-search__input"
                aria-label="Tìm nhanh tiêu chí trong phiếu"
              />
              {searchText && (
                <button type="button" className="qc-exec-search__clear" onClick={() => setSearchText('')} aria-label="Xoá từ khoá">
                  <CloseCircleFilled />
                </button>
              )}
            </div>
          )}

          {!readOnly && items.length > 5 && (
            <div role="tablist" className="qc-task-chips">
              {filters.map((f) => {
                const active = filterMode === f.value
                const alert = f.value === 'fail' && failTotal > 0
                return (
                  <button
                    key={f.value}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterMode(f.value)}
                    className={[
                      'qc-task-chip',
                      active ? 'qc-task-chip--active' : '',
                      alert ? 'qc-task-chip--alert' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <span>{f.label}</span>
                  </button>
                )
              })}
            </div>
          )}

          {groupEntries.length >= 2 && (
            <div className="qc-group-jumps" aria-label="Nhảy nhanh tới nhóm tiêu chí">
              {groupEntries.map(([name, entries], idx) => {
                const rated = entries.filter((e) => e.rating.result !== 'UNRATED').length
                const done = rated === entries.length
                return (
                  <button
                    key={name}
                    type="button"
                    className={done ? 'qc-group-jump qc-group-jump--done' : 'qc-group-jump'}
                    onClick={() => jumpToGroup(name, idx)}
                  >
                    <span className="qc-group-jump__name">{name}</span>
                    <span className="qc-group-jump__count">
                      {rated}/{entries.length}
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}

      {groupEntries.map(([name, entries], idx) => {
        const visible = entries.filter((e) => matchesFilter(filterMode, e.rating.result) && matchesSearch(e.item))
        if (visible.length === 0) return null
        const unratedIds = entries
          .filter((e) => e.rating.result === 'UNRATED')
          .map((e) => e.item.criterionId)
        return (
          <div key={name} id={`qc-exec-group-${idx}`} style={{ scrollMarginTop: 84 }}>
            <ExecutionCriteriaGroup
              name={name}
              ratedCount={entries.filter((e) => e.rating.result !== 'UNRATED').length}
              totalCount={entries.length}
              failCount={entries.filter((e) => e.rating.result === 'FAIL').length}
              collapsed={collapsed.has(name)}
              onToggle={() => toggleGroup(name)}
              onQuickPassGroup={
                !readOnly && onQuickPassGroup && unratedIds.length > 0
                  ? () => onQuickPassGroup(name, unratedIds)
                  : undefined
              }
            >
              {visible.map(({ item, index, rating }) => (
                <InspectionCriterionCard
                  key={item.id}
                  index={index}
                  item={item}
                  rating={rating}
                  onSetResult={onSetResult}
                  onSetComment={onSetComment}
                  onSetEvidence={onSetEvidence}
                  inspectionId={insId}
                  inspectorName={inspectorName}
                  restaurantName={restaurantName}
                  gpsCoords={gpsCoords}
                  readOnly={readOnly}
                  highlighted={highlightId === item.criterionId}
                />
              ))}
            </ExecutionCriteriaGroup>
          </div>
        )
      })}

      {(normalizedQuery || (!readOnly && filterMode !== 'all')) &&
        groupEntries.every(([, entries]) =>
          entries.every((e) => !(matchesFilter(filterMode, e.rating.result) && matchesSearch(e.item))),
        ) && (
          <div style={{ padding: 24, textAlign: 'center', fontSize: 15, color: 'rgba(60, 60, 67, 0.62)' }}>
            {normalizedQuery
              ? `Không tìm thấy tiêu chí khớp "${searchText.trim()}"`
              : filterMode === 'unrated'
                ? 'Đã chấm hết tiêu chí 🎉'
                : 'Chưa có tiêu chí Không đạt'}
          </div>
        )}
    </div>
  )
}
