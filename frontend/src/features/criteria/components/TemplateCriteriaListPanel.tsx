import { CheckSquareOutlined, SearchOutlined } from '@ant-design/icons'
import { Button, Checkbox, Empty, Flex, Input, Select, Tag } from 'antd'
import { useMemo, useState } from 'react'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import { IMPACT_LEVELS, type Criterion } from '@/features/criteria/criteria.types'
import type { TemplateGroupStat } from './TemplateGroupSidebar'

interface TemplateCriteriaListPanelProps {
  allCriteria: Criterion[]
  activeGroupId: number | 'ALL'
  currentGroup?: TemplateGroupStat
  companyId: number | null
  selectedSet: Set<number>
  onToggleIds: (ids: readonly number[], turnOn: boolean) => void
}

export function TemplateCriteriaListPanel({
  allCriteria,
  activeGroupId,
  currentGroup,
  companyId,
  selectedSet,
  onToggleIds,
}: TemplateCriteriaListPanelProps) {
  const [keyword, setKeyword] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SELECTED' | 'UNSELECTED'>('ALL')
  const [impactFilter, setImpactFilter] = useState<number | 'ALL'>('ALL')

  const displayedCriteria = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    const baseList = activeGroupId === 'ALL' ? allCriteria : (currentGroup?.items ?? [])
    return baseList.filter((c) => {
      const isSelected = selectedSet.has(c.id)
      if (statusFilter === 'SELECTED' && !isSelected) return false
      if (statusFilter === 'UNSELECTED' && isSelected) return false
      if (impactFilter !== 'ALL' && c.baseImpact !== impactFilter) return false
      if (q) {
        if (
          !c.code.toLowerCase().includes(q) &&
          !c.name.toLowerCase().includes(q) &&
          !(c.groupName ?? '').toLowerCase().includes(q) &&
          !(c.checkMethod ?? '').toLowerCase().includes(q)
        ) {
          return false
        }
      }
      return true
    })
  }, [allCriteria, activeGroupId, currentGroup, statusFilter, impactFilter, keyword, selectedSet])

  const displayedIds = useMemo(() => displayedCriteria.map((c) => c.id), [displayedCriteria])
  const selectedInDisplayed = useMemo(
    () => displayedIds.filter((id) => selectedSet.has(id)).length,
    [displayedIds, selectedSet],
  )
  const allDisplayedChecked = displayedIds.length > 0 && selectedInDisplayed === displayedIds.length
  const indeterminateDisplayed = selectedInDisplayed > 0 && selectedInDisplayed < displayedIds.length

  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.88)',
        border: '1px solid rgba(255, 255, 255, 0.7)',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        borderRadius: 16,
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          padding: '12px 18px',
          borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
          background: 'rgba(248, 250, 252, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <Flex align="center" gap={10} wrap>
          <span
            style={{
              width: 22,
              height: 22,
              borderRadius: 6,
              background: '#2563eb',
              color: '#ffffff',
              fontSize: 12,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            2
          </span>
          <span style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
            {currentGroup ? currentGroup.name : 'Tất cả tiêu chí kiểm soát'}
          </span>
          <Tag color="blue" style={{ margin: 0, borderRadius: 999, fontWeight: 600 }}>
            Đã chọn {selectedInDisplayed} / {displayedCriteria.length} tiêu chí
          </Tag>
        </Flex>

        <Flex align="center" gap={8} wrap>
          <Input
            allowClear
            prefix={<SearchOutlined style={{ color: '#64748b' }} />}
            placeholder="Tìm mã hoặc tên tiêu chí..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            style={{ width: 230 }}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 135 }}
            options={[
              { value: 'ALL', label: 'Mọi trạng thái' },
              { value: 'SELECTED', label: 'Đã tick chọn' },
              { value: 'UNSELECTED', label: 'Chưa chọn' },
            ]}
          />
          <Select
            value={impactFilter}
            onChange={setImpactFilter}
            style={{ width: 120 }}
            options={[
              { value: 'ALL', label: 'Mọi mức độ' },
              ...IMPACT_LEVELS.map((lv) => ({ value: lv, label: `Mức ${lv}` })),
            ]}
          />
          <Button
            type={allDisplayedChecked ? 'default' : 'primary'}
            ghost={!allDisplayedChecked}
            icon={<CheckSquareOutlined />}
            disabled={displayedIds.length === 0}
            onClick={() => onToggleIds(displayedIds, !allDisplayedChecked)}
          >
            {allDisplayedChecked ? 'Bỏ chọn nhóm này' : 'Chọn hết nhóm này'}
          </Button>
        </Flex>
      </div>

      <div
        style={{
          padding: '9px 18px',
          borderBottom: '1px solid #eef2f6',
          background: '#fafbfc',
          display: 'grid',
          gridTemplateColumns: '36px 120px 1fr 100px',
          alignItems: 'center',
          gap: 12,
          fontSize: 12,
          fontWeight: 700,
          color: '#64748b',
          textTransform: 'uppercase',
          letterSpacing: '0.04em',
        }}
      >
        <Checkbox
          checked={allDisplayedChecked}
          indeterminate={indeterminateDisplayed}
          disabled={displayedIds.length === 0}
          onChange={(e) => onToggleIds(displayedIds, e.target.checked)}
        />
        <span>Mã tiêu chí</span>
        <span>Nội dung tiêu chí kiểm soát</span>
        <span style={{ textAlign: 'right' }}>Mức độ</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {displayedCriteria.length === 0 ? (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Không có tiêu chí nào khớp bộ lọc"
            style={{ margin: '56px 0' }}
          />
        ) : (
          displayedCriteria.map((c) => {
            const checked = selectedSet.has(c.id)
            const isOtherCompany = c.groupCompanyId !== null && c.groupCompanyId !== companyId

            return (
              <div
                key={c.id}
                onClick={() => onToggleIds([c.id], !checked)}
                style={{
                  padding: '11px 18px',
                  borderBottom: '1px solid rgba(15, 23, 42, 0.05)',
                  background: checked ? 'rgba(239, 246, 255, 0.85)' : 'transparent',
                  cursor: 'pointer',
                  display: 'grid',
                  gridTemplateColumns: '36px 120px 1fr 100px',
                  alignItems: 'center',
                  gap: 12,
                  transition: 'background-color 0.12s ease',
                }}
              >
                <Checkbox
                  checked={checked}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => onToggleIds([c.id], e.target.checked)}
                />
                <div>
                  <span className="code-tag--blue">{c.code}</span>
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13.5, fontWeight: checked ? 600 : 500, color: '#0f172a', lineHeight: 1.4 }}>
                    {c.name}
                    {!c.active && (
                      <Tag color="default" style={{ marginLeft: 8, fontSize: 11 }}>
                        Đã ngưng
                      </Tag>
                    )}
                    {isOtherCompany && (
                      <Tag color="warning" style={{ marginLeft: 8, fontSize: 11 }}>
                        Khác công ty
                      </Tag>
                    )}
                  </div>
                  {(activeGroupId === 'ALL' || c.checkMethod) && (
                    <div
                      style={{
                        fontSize: 12,
                        color: '#64748b',
                        marginTop: 2,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {activeGroupId === 'ALL' && c.groupName ? `[${c.groupName}] ` : ''}
                      {c.checkMethod ?? ''}
                    </div>
                  )}
                </div>
                <div style={{ textAlign: 'right' }}>
                  <ImpactTag value={c.baseImpact} />
                </div>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
