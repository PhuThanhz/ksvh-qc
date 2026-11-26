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
}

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
}: Props) {
  const [filterMode, setFilterMode] = useState<FilterMode>('all')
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
    { value: 'all', label: `Tất cả (${items.length})` },
    { value: 'unrated', label: `Chưa chấm (${items.length - ratedTotal})` },
    { value: 'fail', label: `Lỗi (${failTotal})` },
  ]

  const toggleGroup = (name: string) =>
    setCollapsed((prev) => {
      const next = new Set(prev)
      if (next.has(name)) next.delete(name)
      else next.add(name)
      return next
    })

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {!readOnly && items.length > 5 && (
        <div role="tablist" style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 2 }}>
          {filters.map((f) => {
            const active = filterMode === f.value
            return (
              <button
                key={f.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilterMode(f.value)}
                style={{
                  flex: 'none',
                  height: 32,
                  padding: '0 14px',
                  borderRadius: 'var(--radius-full)',
                  border: `1px solid ${active ? 'var(--app-info)' : 'var(--app-border)'}`,
                  background: active ? 'var(--app-info)' : 'var(--app-surface)',
                  color: active ? 'var(--app-on-dark)' : 'var(--app-text-body)',
                  fontSize: 13,
                  fontWeight: 600,
                  fontFamily: 'inherit',
                }}
              >
                {f.label}
              </button>
            )
          })}
        </div>
      )}

      {[...groups.entries()].map(([name, entries]) => {
        const visible = entries.filter((e) => matchesFilter(filterMode, e.rating.result))
        if (visible.length === 0) return null
        return (
          <ExecutionCriteriaGroup
            key={name}
            name={name}
            ratedCount={entries.filter((e) => e.rating.result !== 'UNRATED').length}
            totalCount={entries.length}
            failCount={entries.filter((e) => e.rating.result === 'FAIL').length}
            collapsed={collapsed.has(name)}
            onToggle={() => toggleGroup(name)}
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
        )
      })}

      {!readOnly && filterMode !== 'all' && [...groups.values()].every((g) => g.every((e) => !matchesFilter(filterMode, e.rating.result))) && (
        <div style={{ padding: 24, textAlign: 'center', fontSize: 13, color: 'var(--app-text-secondary)' }}>
          {filterMode === 'unrated' ? 'Đã chấm hết tiêu chí 🎉' : 'Chưa có tiêu chí Không đạt'}
        </div>
      )}
    </div>
  )
}
