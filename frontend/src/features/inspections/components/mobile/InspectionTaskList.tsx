import { CloseOutlined, FilterOutlined, SearchOutlined } from '@ant-design/icons'
import { Pagination } from 'antd'
import { ErrorBlock } from 'antd-mobile'
import dayjs from 'dayjs'
import { useMemo, useRef, useState } from 'react'
import { QcInspectionCard } from './QcInspectionCard'
import { TaskFilterChips } from './TaskFilterChips'
import { TaskFilterSheet, type TaskSubFilters } from './TaskFilterSheet'
import { TASK_FILTER_OPTIONS, matchesFilter, sortByPriority, type TaskFilter } from './taskFilters'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

interface Props {
  tasks?: InspectionResponse[]
  allInspections?: InspectionResponse[]
  loading?: boolean
  canPerform?: boolean
}

const PAGE_SIZE = 12
const DEFAULT_SUB: TaskSubFilters = { kind: 'ALL', restaurantId: 'ALL', month: 'ALL' }
const KIND_LABEL: Record<string, string> = { PERIODIC: 'Định kỳ', SURPRISE: 'Đột xuất', VERIFICATION: 'Khắc phục' }

const EMPTY_TEXT: Record<TaskFilter, string> = {
  all: 'Chưa có phiếu kiểm tra nào.',
  assigned: 'Không còn phiếu nào chưa chấm.',
  in_progress: 'Không có phiếu nào đang chấm dở.',
  awaiting: 'Chưa có phiếu nào đã nộp đang chờ xử lý.',
  completed: 'Chưa có phiếu nào hoàn thành.',
  has_findings: 'Không có phiếu nào phát hiện lỗi.',
  overdue: 'Tốt! Không có phiếu nào quá hạn.',
}

export function InspectionTaskList({ tasks, allInspections, loading, canPerform = true }: Props) {
  const [filter, setFilter] = useState<TaskFilter>('all')
  const [keyword, setKeyword] = useState('')
  const [sub, setSub] = useState<TaskSubFilters>(DEFAULT_SUB)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [page, setPage] = useState(1)
  const listTopRef = useRef<HTMLDivElement>(null)

  const merged = useMemo(() => {
    const map = new Map<number, InspectionResponse>()
    for (const item of tasks ?? []) map.set(item.id, item)
    for (const item of allInspections ?? []) {
      if (!map.has(item.id)) map.set(item.id, item)
    }
    return sortByPriority(Array.from(map.values()))
  }, [tasks, allInspections])

  const restaurantOptions = useMemo(() => {
    const map = new Map<number, string>()
    for (const i of merged) {
      if (i.restaurantId && i.restaurantName) map.set(i.restaurantId, i.restaurantName)
    }
    return Array.from(map.entries())
      .sort((a, b) => a[1].localeCompare(b[1], 'vi'))
      .map(([id, name]) => ({ value: id, label: name }))
  }, [merged])

  const monthOptions = useMemo(() => {
    const set = new Set<string>()
    for (const i of merged) {
      const m = dayjs(i.submittedAt ?? i.createdAt).format('YYYY-MM')
      if (m && m !== 'Invalid Date') set.add(m)
    }
    return Array.from(set)
      .sort((a, b) => b.localeCompare(a))
      .map((m) => ({ value: m, label: `Tháng ${dayjs(`${m}-01`).format('MM/YYYY')}` }))
  }, [merged])

  const baseFiltered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    return merged.filter((i) => {
      if (sub.kind !== 'ALL' && i.inspectionType !== sub.kind) return false
      if (sub.restaurantId !== 'ALL' && i.restaurantId !== sub.restaurantId) return false
      if (sub.month !== 'ALL' && dayjs(i.submittedAt ?? i.createdAt).format('YYYY-MM') !== sub.month) return false
      if (!kw) return true
      return (
        i.code.toLowerCase().includes(kw) ||
        (i.restaurantName ?? '').toLowerCase().includes(kw) ||
        (i.templateName ?? '').toLowerCase().includes(kw) ||
        i.topicNames.some((t) => t.toLowerCase().includes(kw))
      )
    })
  }, [merged, sub, keyword])

  const counts = useMemo(() => {
    const result = {} as Record<TaskFilter, number>
    for (const opt of TASK_FILTER_OPTIONS) result[opt.key] = baseFiltered.filter((i) => matchesFilter(i, opt.key)).length
    return result
  }, [baseFiltered])

  const filtered = useMemo(() => baseFiltered.filter((i) => matchesFilter(i, filter)), [baseFiltered, filter])
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = useMemo(
    () => filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [filtered, safePage],
  )

  const activeSubCount = (sub.kind !== 'ALL' ? 1 : 0) + (sub.restaurantId !== 'ALL' ? 1 : 0) + (sub.month !== 'ALL' ? 1 : 0)
  const selectedRestName = restaurantOptions.find((r) => r.value === sub.restaurantId)?.label

  return (
    <div ref={listTopRef} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
              placeholder="Tìm mã phiếu, nhà hàng, mẫu..."
              aria-label="Tìm phiếu"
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
            {sub.kind !== 'ALL' && (
              <button type="button" className="qc-active-tag" onClick={() => { setSub((s) => ({ ...s, kind: 'ALL' })); setPage(1) }}>
                {KIND_LABEL[sub.kind] ?? sub.kind} <CloseOutlined style={{ fontSize: 10 }} />
              </button>
            )}
            {sub.month !== 'ALL' && (
              <button type="button" className="qc-active-tag" onClick={() => { setSub((s) => ({ ...s, month: 'ALL' })); setPage(1) }}>
                Tháng {dayjs(`${sub.month}-01`).format('MM/YYYY')} <CloseOutlined style={{ fontSize: 10 }} />
              </button>
            )}
            {selectedRestName && (
              <button type="button" className="qc-active-tag" onClick={() => { setSub((s) => ({ ...s, restaurantId: 'ALL' })); setPage(1) }}>
                {selectedRestName} <CloseOutlined style={{ fontSize: 10 }} />
              </button>
            )}
          </div>
        )}

        <TaskFilterChips
          value={filter}
          counts={counts}
          onChange={(next) => {
            setFilter(next)
            setPage(1)
          }}
        />
      </div>

      {paged.length > 0 ? (
        <>
          <div className="qc-card-grid">
            {paged.map((t) => (
              <QcInspectionCard key={t.id} inspection={t} canPerform={canPerform} />
            ))}
          </div>

          {filtered.length > PAGE_SIZE && (
            <div className="qc-task-pagination">
              <span className="qc-task-pagination__info">
                Hiển thị {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} / {filtered.length} phiếu
              </span>
              <Pagination
                size="small"
                current={safePage}
                pageSize={PAGE_SIZE}
                total={filtered.length}
                showSizeChanger={false}
                onChange={(next) => {
                  setPage(next)
                  listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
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
              title="Không có biên bản phù hợp"
              description={activeSubCount > 0 || keyword.trim() ? 'Thử đổi bộ lọc hoặc từ khoá tìm kiếm.' : EMPTY_TEXT[filter]}
            />
          </div>
        )
      )}

      <TaskFilterSheet
        open={sheetOpen}
        value={sub}
        restaurantOptions={restaurantOptions}
        monthOptions={monthOptions}
        matchedCount={filtered.length}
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
