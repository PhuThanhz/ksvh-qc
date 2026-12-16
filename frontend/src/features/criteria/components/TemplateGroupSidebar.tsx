import { SearchOutlined } from '@ant-design/icons'
import { Checkbox, Input } from 'antd'
import { useMemo, useState } from 'react'
import { ClampText } from '@/components/data-display/ClampText'
import type { Criterion } from '@/features/criteria/criteria.types'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

export interface TemplateGroupStat {
  id: number
  name: string
  items: Criterion[]
  selectedCount: number
}

interface TemplateGroupSidebarProps {
  allCriteria: Criterion[]
  groupStats: TemplateGroupStat[]
  activeGroupId: number | 'ALL'
  selectedCount: number
  onSelectGroup: (groupId: number | 'ALL') => void
  onToggleIds: (ids: readonly number[], turnOn: boolean) => void
}

interface GroupRow {
  id: number | 'ALL'
  name: string
  ids: number[]
  selected: number
}

/**
 * Danh sách nhóm: tick ô để chọn cả nhóm, bấm tên để chỉ xem nhóm đó. Điện thoại: thành dải cuộn ngang.
 * Có ô tìm nhóm (không phân biệt dấu) cho danh mục nhiều nhóm; "Tất cả" luôn ghim trên cùng.
 */
export function TemplateGroupSidebar({
  allCriteria,
  groupStats,
  activeGroupId,
  selectedCount,
  onSelectGroup,
  onToggleIds,
}: TemplateGroupSidebarProps) {
  const [keyword, setKeyword] = useState('')
  const query = foldSearchText(keyword)

  const allRow: GroupRow = { id: 'ALL', name: 'Tất cả', ids: allCriteria.map((c) => c.id), selected: selectedCount }
  const groupRows = useMemo(
    () =>
      groupStats
        .filter((g) => matchesSearch(query, g.name))
        .map((g): GroupRow => ({ id: g.id, name: g.name, ids: g.items.map((c) => c.id), selected: g.selectedCount })),
    [groupStats, query],
  )

  const renderRow = (g: GroupRow) => (
    <div key={g.id} className={activeGroupId === g.id ? 'template-group is-active' : 'template-group'}>
      <Checkbox
        aria-label={`Chọn hết ${g.name}`}
        disabled={g.ids.length === 0}
        checked={g.ids.length > 0 && g.selected === g.ids.length}
        indeterminate={g.selected > 0 && g.selected < g.ids.length}
        onChange={(e) => onToggleIds(g.ids, e.target.checked)}
      />
      <button type="button" className="template-group__btn" aria-current={activeGroupId === g.id} onClick={() => onSelectGroup(g.id)}>
        <span className="template-group__name"><ClampText text={g.name} /></span>
        <span className={g.selected > 0 ? 'template-group__count has-value' : 'template-group__count'}>
          {g.selected > 0 ? `${g.selected}/${g.ids.length}` : g.ids.length}
        </span>
      </button>
    </div>
  )

  return (
    <div className="template-groups-pane">
      {groupStats.length > 0 && (
        <div className="template-groups-pane__tools">
          <Input
            className="template-groups-search"
            allowClear
            prefix={<SearchOutlined />}
            placeholder={`Tìm trong ${groupStats.length} nhóm`}
            aria-label="Tìm nhóm tiêu chí"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
          />
        </div>
      )}
      <nav className="template-groups" aria-label="Nhóm tiêu chí">
        {renderRow(allRow)}
        {groupRows.map(renderRow)}
        {query && groupRows.length === 0 && <div className="template-groups__empty">Không có nhóm nào khớp “{keyword.trim()}”</div>}
      </nav>
    </div>
  )
}
