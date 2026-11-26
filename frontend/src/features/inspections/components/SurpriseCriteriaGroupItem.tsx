import { RightOutlined } from '@ant-design/icons'
import { Checkbox, Flex } from 'antd'
import { memo } from 'react'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'

export interface SurpriseCriteriaGroupItemProps {
  group: CriterionGroup
  isExpanded: boolean
  groupCriteria: Criterion[]
  allGroupCriteria: Criterion[]
  selectedSet: Set<number>
  keyword: string
  onToggleExpand: (groupId: number) => void
  onToggleGroup: (groupId: number, checkAll: boolean) => void
  onToggleCriterion: (criterionId: number) => void
}

export const SurpriseCriteriaGroupItem = memo(function SurpriseCriteriaGroupItem({
  group,
  isExpanded,
  groupCriteria,
  allGroupCriteria,
  selectedSet,
  keyword,
  onToggleExpand,
  onToggleGroup,
  onToggleCriterion,
}: SurpriseCriteriaGroupItemProps) {
  if (allGroupCriteria.length === 0 && keyword.trim()) return null

  const selectedInGroup = allGroupCriteria.filter((c) => selectedSet.has(c.id)).length
  const allChecked = allGroupCriteria.length > 0 && selectedInGroup === allGroupCriteria.length
  const indeterminate = selectedInGroup > 0 && selectedInGroup < allGroupCriteria.length

  return (
    <div
      style={{
        borderRadius: 10,
        border: '1px solid #e2e8f0',
        background: '#ffffff',
        overflow: 'hidden',
        transition: 'border-color 0.16s ease, box-shadow 0.16s ease',
      }}
    >
      {/* Tiêu đề nhóm tiêu chí */}
      <div
        style={{
          padding: '10px 14px',
          background: selectedInGroup > 0 ? '#f8fafc' : '#ffffff',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
          userSelect: 'none',
          borderBottom: isExpanded ? '1px solid #f1f5f9' : 'none',
        }}
        onClick={() => onToggleExpand(group.id)}
      >
        <Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
          <span
            style={{
              fontSize: 12,
              color: '#64748b',
              transition: 'transform 0.16s ease',
              transform: isExpanded ? 'rotate(90deg)' : 'rotate(0deg)',
            }}
          >
            <RightOutlined />
          </span>

          <div onClick={(e) => e.stopPropagation()}>
            <Checkbox
              checked={allChecked}
              indeterminate={indeterminate}
              onChange={(e) => onToggleGroup(group.id, e.target.checked)}
            />
          </div>

          <div style={{ minWidth: 0 }}>
            <span style={{ fontWeight: 650, color: '#0f172a', fontSize: 13.5 }}>{group.name}</span>
            <span style={{ fontSize: 12, color: '#64748b', marginLeft: 8 }}>({group.code})</span>
          </div>
        </Flex>

        <Flex align="center" gap={8}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: selectedInGroup > 0 ? '#0f172a' : '#64748b',
              background: selectedInGroup > 0 ? '#f1f5f9' : 'transparent',
              padding: '1px 8px',
              borderRadius: 999,
            }}
          >
            {selectedInGroup} / {allGroupCriteria.length} tiêu chí
          </span>
        </Flex>
      </div>

      {/* Danh sách các tiêu chí nhỏ bên trong nhóm */}
      {isExpanded && (
        <div style={{ padding: '6px 12px 10px', background: '#fafbfc' }}>
          {groupCriteria.length === 0 ? (
            <div style={{ padding: '8px 12px', color: '#94a3b8', fontSize: 12.5 }}>
              {keyword.trim()
                ? 'Không tìm thấy tiêu chí nào khớp từ khoá trong nhóm này'
                : 'Nhóm này chưa có tiêu chí'}
            </div>
          ) : (
            <Flex vertical gap={6}>
              {groupCriteria.map((c) => {
                const isChecked = selectedSet.has(c.id)
                return (
                  <div
                    key={c.id}
                    onClick={() => onToggleCriterion(c.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: 10,
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: isChecked ? '#ffffff' : 'transparent',
                      border: isChecked ? '1px solid #cbd5e1' : '1px solid transparent',
                      boxShadow: isChecked ? '0 1px 2px rgba(15, 23, 42, 0.04)' : 'none',
                      cursor: 'pointer',
                      transition: 'background-color 0.12s ease, border-color 0.12s ease',
                    }}
                  >
                    <Checkbox
                      checked={isChecked}
                      onChange={() => onToggleCriterion(c.id)}
                      onClick={(e) => e.stopPropagation()}
                      style={{ marginTop: 2 }}
                    />

                    <div style={{ minWidth: 0, flex: 1, lineHeight: 1.35 }}>
                      <Flex align="center" gap={8} wrap="wrap">
                        <span className="code-tag--blue">{c.code}</span>
                        <span
                          style={{
                            fontSize: 13,
                            fontWeight: isChecked ? 600 : 500,
                            color: isChecked ? '#0f172a' : '#334155',
                          }}
                        >
                          {c.name}
                        </span>
                      </Flex>
                      {c.checkMethod && (
                        <div style={{ fontSize: 11.5, color: '#64748b', marginTop: 3 }}>
                          {c.checkMethod}
                        </div>
                      )}
                    </div>

                    <div style={{ flexShrink: 0 }}>
                      <ImpactTag value={c.baseImpact} />
                    </div>
                  </div>
                )
              })}
            </Flex>
          )}
        </div>
      )}
    </div>
  )
})
