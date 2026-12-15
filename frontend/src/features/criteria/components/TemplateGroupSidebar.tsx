import { Checkbox } from 'antd'
import { ClampText } from '@/components/data-display/ClampText'
import type { Criterion } from '@/features/criteria/criteria.types'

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

/** Danh sách nhóm: tick ô để chọn cả nhóm, bấm tên để chỉ xem nhóm đó. Điện thoại: thành dải cuộn ngang. */
export function TemplateGroupSidebar({
  allCriteria,
  groupStats,
  activeGroupId,
  selectedCount,
  onSelectGroup,
  onToggleIds,
}: TemplateGroupSidebarProps) {
  const rows = [
    { id: 'ALL' as const, name: 'Tất cả', ids: allCriteria.map((c) => c.id), selected: selectedCount },
    ...groupStats.map((g) => ({ id: g.id, name: g.name, ids: g.items.map((c) => c.id), selected: g.selectedCount })),
  ]
  return (
    <nav className="template-groups" aria-label="Nhóm tiêu chí">
      {rows.map((g) => (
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
      ))}
    </nav>
  )
}
