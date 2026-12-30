import { SearchOutlined } from '@ant-design/icons'
import { useEffect, useState } from 'react'
import { SegmentedTabs } from '@/components/data-entry/SegmentedTabs'
import { InspectionCriterionCard, type CriterionRating } from '@/features/inspections/components/InspectionCriterionCard'
import { ExecutionCriteriaGroup } from '@/features/inspections/components/mobile/ExecutionCriteriaGroup'
import { criterionAnchorId, getMissingRequirement } from '@/features/inspections/components/mobile/ExecutionValidation'
import type { InspectionItemResponse, ItemResult } from '@/features/inspections/inspection.types'
import { foldSearchText, matchesSearch } from '@/utils/search-text'
import { QcListSearch } from './QcListSearch'

type FilterMode = 'all' | 'unrated' | 'fail' | 'incomplete'

/** Yêu cầu cuộn tới một tiêu chí (nonce đổi mỗi lần bấm Gửi để cuộn lại dù cùng tiêu chí). */
export interface CriterionFocusRequest {
  criterionId: number
  groupName: string
  nonce: number
}

interface Props {
  items?: InspectionItemResponse[]
  /** Tên mẫu phiếu hoặc chuyên đề, đặt cạnh nút tìm. */
  intro: string
  insId: number
  inspectorName?: string
  restaurantName?: string
  gpsCoords?: string
  highlightId?: number | null
  focusRequest?: CriterionFocusRequest | null
  getRating: (item: InspectionItemResponse) => CriterionRating
  onSetResult: (criterionId: number, result: ItemResult) => void
  onSetComment: (criterionId: number, comment: string) => void
  onSetEvidence: (criterionId: number, urls: string) => void
  onQuickPassGroup?: (groupName: string, criterionIds: number[]) => void
  onQuickPassRemaining?: () => void
}

/** Mở sẵn nhóm đầu tiên còn câu chưa chấm, gập các nhóm khác: danh sách nhóm thành mục lục và trang nhẹ hơn. */
function initialCollapsed(items: InspectionItemResponse[], getRating: Props['getRating']): ReadonlySet<string> {
  const current = items.find((it) => getRating(it).result === 'UNRATED')
  const names = new Set(items.map((it) => it.groupName || 'Khác'))
  if (current) names.delete(current.groupName || 'Khác')
  return names
}

const needsDetails = (rating: CriterionRating) => rating.result !== 'UNRATED' && getMissingRequirement(rating) != null

export function ExecutionCriteriaList({
  items = [],
  intro,
  insId,
  inspectorName,
  restaurantName,
  gpsCoords,
  highlightId,
  focusRequest,
  getRating,
  onSetResult,
  onSetComment,
  onSetEvidence,
  onQuickPassGroup,
  onQuickPassRemaining,
}: Props) {
  const [filterMode, setFilterMode] = useState<FilterMode>('all')
  const [searchText, setSearchText] = useState('')
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => initialCollapsed(items, getRating))
  const [searchOpen, setSearchOpen] = useState(false)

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
    if (filterMode !== 'all') setFilterMode('all')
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

  const ratings = [...groups.values()].flatMap((entries) => entries.map((e) => e.rating))
  const filters = [
    { value: 'all', label: 'Tất cả', count: items.length },
    { value: 'unrated', label: 'Chưa chấm', count: ratings.filter((r) => r.result === 'UNRATED').length },
    { value: 'fail', label: 'Có lỗi', count: ratings.filter((r) => r.result === 'FAIL').length },
    { value: 'incomplete', label: 'Thiếu', count: ratings.filter(needsDetails).length },
  ] as const
  const unratedCount = filters[1].count
  // Nhóm lọc rỗng thì không chiếm chỗ; chưa chấm câu nào thì chưa có gì để lọc
  const usefulFilters = filters.filter((f) => f.value === 'all' || f.value === filterMode || f.count > 0)
  const showFilters = filterMode !== 'all' || unratedCount < items.length

  const toggleGroup = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })

  const groupEntries = [...groups.entries()]
  const query = foldSearchText(searchText)
  const visibleGroups = groupEntries.map(([name, entries]) => ({
    name, entries,
    visible: entries.filter(({ rating, item }) => {
      if (filterMode === 'unrated' && rating.result !== 'UNRATED') return false
      if (filterMode === 'fail' && rating.result !== 'FAIL') return false
      if (filterMode === 'incomplete' && !needsDetails(rating)) return false
      return matchesSearch(query, item.criterionName, item.criterionCode, item.groupName)
    }),
  })).filter(({ visible }) => visible.length > 0)

  const isFiltering = query !== '' || filterMode !== 'all'

  return (
    <div className="ios-criteria">
      <div className="ios-criteria__controls">
        <div className="ios-criteria__intro">
          <p>{intro}</p>
          <button type="button" aria-label="Tìm tiêu chí" aria-expanded={searchOpen}
            onClick={() => { setSearchOpen(!searchOpen); setSearchText('') }}>
            <SearchOutlined aria-hidden />
          </button>
        </div>
        {searchOpen && <QcListSearch label="Tìm nhanh tiêu chí trong phiếu" placeholder="Tên hoặc mã tiêu chí" value={searchText} onChange={setSearchText} />}
        {showFilters && <SegmentedTabs label="Lọc tiêu chí kiểm tra" value={filterMode} options={usefulFilters} onChange={setFilterMode} />}
      </div>

      {visibleGroups.map(({ name, entries, visible }) => {
        const unratedIds = entries
          .filter((e) => e.rating.result === 'UNRATED')
          .map((e) => e.item.criterionId)
        return (
            <ExecutionCriteriaGroup
              key={name}
              name={name}
              ratedCount={entries.filter((e) => e.rating.result !== 'UNRATED').length}
              totalCount={entries.length}
              failCount={entries.filter((e) => e.rating.result === 'FAIL').length}
              collapsed={!isFiltering && collapsed.has(name)}
              onToggle={() => toggleGroup(name)}
              onQuickPassGroup={
                onQuickPassGroup && unratedIds.length > 0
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
                  highlighted={highlightId === item.criterionId}
                />
              ))}
            </ExecutionCriteriaGroup>
        )
      })}

      {!isFiltering && onQuickPassRemaining && unratedCount > 0 && (
        <button type="button" className="ios-criteria__pass-all" onClick={onQuickPassRemaining}>
          Chấm Đạt {unratedCount} câu chưa chấm trong phiếu
        </button>
      )}

      {visibleGroups.length === 0 && (query || filterMode !== 'all') && (
          <div className="qc-list-state">
            <strong>{query ? 'Không tìm thấy tiêu chí phù hợp' : filterMode === 'incomplete' ? 'Không có tiêu chí cần bổ sung' : 'Không có tiêu chí ở trạng thái này'}</strong>
            <button type="button" className="qc-plain-action" onClick={() => { setSearchText(''); setFilterMode('all') }}>Xem tất cả tiêu chí</button>
          </div>
      )}
    </div>
  )
}
