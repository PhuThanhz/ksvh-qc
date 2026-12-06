import { SearchOutlined } from '@ant-design/icons'
import { ErrorBlock } from 'antd-mobile'
import { useMemo, useState } from 'react'
import { QcInspectionCard } from './QcInspectionCard'
import { TaskFilterChips } from './TaskFilterChips'
import { TASK_FILTER_OPTIONS, matchesFilter, sortByPriority, type TaskFilter } from './taskFilters'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

interface Props {
  tasks?: InspectionResponse[]
  allInspections?: InspectionResponse[]
  loading?: boolean
  canPerform?: boolean
}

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

  const merged = useMemo(() => {
    const map = new Map<number, InspectionResponse>()
    for (const item of tasks ?? []) map.set(item.id, item)
    for (const item of allInspections ?? []) {
      if (!map.has(item.id)) map.set(item.id, item)
    }
    return sortByPriority(Array.from(map.values()))
  }, [tasks, allInspections])

  const counts = useMemo(() => {
    const result = {} as Record<TaskFilter, number>
    for (const opt of TASK_FILTER_OPTIONS) result[opt.key] = merged.filter((i) => matchesFilter(i, opt.key)).length
    return result
  }, [merged])

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    return merged.filter((i) => {
      if (!matchesFilter(i, filter)) return false
      if (!kw) return true
      return (
        i.code.toLowerCase().includes(kw) ||
        (i.restaurantName ?? '').toLowerCase().includes(kw) ||
        (i.templateName ?? '').toLowerCase().includes(kw) ||
        i.topicNames.some((t) => t.toLowerCase().includes(kw))
      )
    })
  }, [merged, filter, keyword])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="qc-task-filter">
        <label className="qc-task-search">
          <SearchOutlined className="qc-task-search__icon" />
          <input
            type="search"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm mã phiếu, nhà hàng, mẫu..."
            aria-label="Tìm phiếu"
          />
        </label>
        <TaskFilterChips value={filter} counts={counts} onChange={setFilter} />
      </div>

      {filtered.length > 0 ? (
        <div className="qc-card-grid">
          {filtered.map((t) => (
            <QcInspectionCard key={t.id} inspection={t} canPerform={canPerform} />
          ))}
        </div>
      ) : (
        !loading && (
          <div className="qc-surface-card" style={{ padding: '28px 16px' }}>
            <ErrorBlock
              status="empty"
              style={{ '--image-height': '72px' }}
              title="Không có biên bản phù hợp"
              description={keyword.trim() ? 'Thử đổi từ khoá tìm kiếm.' : EMPTY_TEXT[filter]}
            />
          </div>
        )
      )}
    </div>
  )
}
