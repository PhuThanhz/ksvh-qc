import { SearchOutlined } from '@ant-design/icons'
import { Button, Checkbox, Empty, Input, Segmented, Select } from 'antd'
import { useMemo, useState } from 'react'
import { TemplateCriterionRow } from '@/features/criteria/components/TemplateCriterionRow'
import type { TemplateGroupStat } from '@/features/criteria/components/TemplateGroupSidebar'
import { IMPACT_LEVELS, type Criterion } from '@/features/criteria/criteria.types'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

type StatusFilter = 'ALL' | 'SELECTED' | 'UNSELECTED'

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'SELECTED', label: 'Đã chọn' },
  { value: 'UNSELECTED', label: 'Chưa chọn' },
]

interface TemplateCriteriaListPanelProps {
  /** Các nhóm đang xem: một nhóm, hoặc tất cả. */
  groups: TemplateGroupStat[]
  companyId: number | null
  selectedSet: Set<number>
  onToggleIds: (ids: readonly number[], turnOn: boolean) => void
}

/** Tìm không phân biệt dấu: gõ "nhiet do" vẫn ra "Nhiệt độ". */
const matches = (c: Criterion, q: string) => matchesSearch(q, c.code, c.name, c.groupName, c.checkMethod)

export function TemplateCriteriaListPanel({ groups, companyId, selectedSet, onToggleIds }: TemplateCriteriaListPanelProps) {
  const [keyword, setKeyword] = useState('')
  const [status, setStatus] = useState<StatusFilter>('ALL')
  const [impact, setImpact] = useState<number | 'ALL'>('ALL')

  const sections = useMemo(() => {
    const q = foldSearchText(keyword)
    return groups
      .map((g) => {
        const items = g.items.filter(
          (c) =>
            (status === 'ALL' || selectedSet.has(c.id) === (status === 'SELECTED')) &&
            (impact === 'ALL' || c.baseImpact === impact) &&
            (!q || matches(c, q)),
        )
        return { id: g.id, name: g.name, items, ids: items.map((c) => c.id), selected: items.filter((c) => selectedSet.has(c.id)).length }
      })
      .filter((s) => s.items.length > 0)
  }, [groups, keyword, status, impact, selectedSet])

  const ids = sections.flatMap((s) => s.ids)
  const selected = sections.reduce((sum, s) => sum + s.selected, 0)
  const filtering = keyword.trim() !== '' || status !== 'ALL' || impact !== 'ALL'

  const clearFilters = () => {
    setKeyword('')
    setStatus('ALL')
    setImpact('ALL')
  }

  return (
    <div className="template-pane">
      <div className="sheet-tools template-pane__tools">
        <Checkbox
          aria-label="Chọn hết tiêu chí đang hiện"
          checked={ids.length > 0 && selected === ids.length}
          indeterminate={selected > 0 && selected < ids.length}
          disabled={ids.length === 0}
          onChange={(e) => onToggleIds(ids, e.target.checked)}
        />
        <Input
          allowClear
          className="sheet-tools__search"
          prefix={<SearchOutlined />}
          placeholder="Tìm tiêu chí"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <Segmented<StatusFilter> value={status} onChange={setStatus} options={STATUS_OPTIONS} />
        <Select
          aria-label="Mức độ"
          value={impact}
          onChange={setImpact}
          popupMatchSelectWidth={false}
          options={[{ value: 'ALL', label: 'Mọi mức độ' }, ...IMPACT_LEVELS.map((lv) => ({ value: lv, label: `Mức ${lv}` }))]}
        />
      </div>

      {/* Đổi nhóm thì cuộn lại từ đầu, giữ nguyên bộ lọc */}
      <div key={groups.length === 1 ? groups[0]?.id : 'ALL'} className="template-pane__scroll">
        {sections.length === 0 && (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={filtering ? 'Không có tiêu chí phù hợp' : 'Chưa có tiêu chí'} style={{ margin: '56px 0' }}>
            {filtering && <Button type="link" onClick={clearFilters}>Xoá bộ lọc</Button>}
          </Empty>
        )}
        {sections.map((s) => {
          const full = s.selected === s.ids.length
          return (
            <section key={s.id}>
              {groups.length > 1 && (
                <header className="template-pane__head">
                  <span>{s.name}</span>
                  <button type="button" aria-label={`${full ? 'Bỏ chọn' : 'Chọn hết'} ${s.name}`} onClick={() => onToggleIds(s.ids, !full)}>{full ? 'Bỏ chọn' : 'Chọn hết'}</button>
                </header>
              )}
              {s.items.map((c) => (
                <TemplateCriterionRow
                  key={c.id}
                  criterion={c}
                  checked={selectedSet.has(c.id)}
                  otherCompany={c.groupCompanyId !== null && c.groupCompanyId !== companyId}
                  onToggle={onToggleIds}
                />
              ))}
            </section>
          )
        })}
      </div>
    </div>
  )
}
