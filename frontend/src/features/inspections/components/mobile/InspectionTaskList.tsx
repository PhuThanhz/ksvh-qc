import { SearchOutlined } from '@ant-design/icons'
import { ErrorBlock, Segmented } from 'antd-mobile'
import { useMemo, useState } from 'react'
import { QcInspectionCard } from './QcInspectionCard'
import { SegLabel } from './SegLabel'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

type TaskScope = 'active' | 'processing' | 'completed' | 'all'

interface Props {
  tasks?: InspectionResponse[]
  allInspections?: InspectionResponse[]
  loading?: boolean
  canPerform?: boolean
}

export function InspectionTaskList({ tasks, allInspections, loading, canPerform = true }: Props) {
  const [scope, setScope] = useState<TaskScope>(canPerform ? 'active' : 'all')
  const [keyword, setKeyword] = useState('')

  const merged = useMemo(() => {
    const map = new Map<number, InspectionResponse>()
    for (const item of tasks ?? []) map.set(item.id, item)
    for (const item of allInspections ?? []) {
      if (!map.has(item.id)) map.set(item.id, item)
    }
    return Array.from(map.values())
  }, [tasks, allInspections])

  const counts = useMemo(() => {
    const active = merged.filter((i) => i.status === 'ASSIGNED' || i.status === 'IN_PROGRESS').length
    const processing = merged.filter((i) => i.status === 'SUBMITTED' || i.status === 'AWAITING_ACK').length
    const completed = merged.filter((i) => i.status === 'COMPLETED').length
    return { active, processing, completed, all: merged.length }
  }, [merged])

  const filtered = useMemo(() => {
    const kw = keyword.trim().toLowerCase()
    return merged.filter((i) => {
      if (scope === 'active' && i.status !== 'ASSIGNED' && i.status !== 'IN_PROGRESS') return false
      if (scope === 'processing' && i.status !== 'SUBMITTED' && i.status !== 'AWAITING_ACK') return false
      if (scope === 'completed' && i.status !== 'COMPLETED') return false
      if (!kw) return true
      return (
        i.code.toLowerCase().includes(kw) ||
        (i.restaurantName ?? '').toLowerCase().includes(kw) ||
        (i.templateName ?? '').toLowerCase().includes(kw) ||
        i.topicNames.some((t) => t.toLowerCase().includes(kw))
      )
    })
  }, [merged, scope, keyword])

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="qc-filter-bar">
        <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
          <Segmented
            className="qc-touch-seg"
            value={scope}
            onChange={(v) => setScope(v as TaskScope)}
            options={[
              { label: <SegLabel text="Cần chấm" count={counts.active} />, value: 'active' },
              { label: <SegLabel text="Đang xử lý" count={counts.processing} />, value: 'processing' },
              { label: <SegLabel text="Đã xong" count={counts.completed} />, value: 'completed' },
              { label: <SegLabel text="Tất cả" count={counts.all} />, value: 'all' },
            ]}
          />
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: '#f8fafc',
            border: '1px solid #cbd5e1',
            borderRadius: 9,
            padding: '6px 11px',
            minWidth: 220,
            flex: '1 1 220px',
            maxWidth: 340,
          }}
        >
          <SearchOutlined style={{ color: '#64748b', fontSize: 14 }} />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Tìm mã phiếu, nhà hàng, mẫu..."
            style={{
              border: 'none',
              outline: 'none',
              background: 'transparent',
              width: '100%',
              fontSize: 13,
              color: '#0f172a',
            }}
          />
        </div>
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
              description={
                scope === 'active'
                  ? 'Bạn đã hoàn tất toàn bộ phiếu cần chấm hiện tại. Chuyển sang tab "Hoàn thành" hoặc "Lịch công việc" để tra cứu.'
                  : 'Thử đổi bộ lọc trạng thái hoặc từ khoá tìm kiếm.'
              }
            />
          </div>
        )
      )}
    </div>
  )
}
