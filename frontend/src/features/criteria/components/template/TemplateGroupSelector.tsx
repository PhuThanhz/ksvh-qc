import { AppstoreOutlined } from '@ant-design/icons'
import { Checkbox, Flex, Tag } from 'antd'
import React from 'react'
import type { Criterion } from '@/features/criteria/criteria.types'

export interface GroupStat {
  id: number
  name: string
  items: Criterion[]
  selectedCount: number
}

export interface TemplateGroupSelectorProps {
  groupStats: readonly GroupStat[]
  activeGroupId: number | 'ALL'
  totalCriteriaCount: number
  selectedSet: ReadonlySet<number>
  onSelectGroup: (groupId: number | 'ALL') => void
  onToggleIds: (ids: readonly number[], turnOn: boolean) => void
  allIds: readonly number[]
}

export const TemplateGroupSelector = React.memo(function TemplateGroupSelector({
  groupStats,
  activeGroupId,
  totalCriteriaCount,
  selectedSet,
  onSelectGroup,
  onToggleIds,
  allIds,
}: TemplateGroupSelectorProps) {
  const allSelected = totalCriteriaCount > 0 && selectedSet.size === totalCriteriaCount
  const someSelected = selectedSet.size > 0 && selectedSet.size < totalCriteriaCount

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
          padding: '14px 16px',
          borderBottom: '1px solid rgba(15, 23, 42, 0.06)',
          background: 'rgba(248, 250, 252, 0.65)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Flex align="center" gap={8}>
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
            1
          </span>
          <span style={{ fontSize: 13, fontWeight: 700, color: '#0f172a', textTransform: 'uppercase' }}>
            Chọn nhóm tiêu chí
          </span>
        </Flex>
        <span style={{ fontSize: 12, color: '#64748b', fontWeight: 500 }}>
          {groupStats.length} nhóm
        </span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 10 }}>
        <Flex vertical gap={6}>
          {/* Mục Xem tất cả các nhóm */}
          <div
            onClick={() => onSelectGroup('ALL')}
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              cursor: 'pointer',
              background: activeGroupId === 'ALL' ? '#eff6ff' : 'transparent',
              border: `1px solid ${activeGroupId === 'ALL' ? '#93c5fd' : 'transparent'}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              transition: 'all 0.15s ease',
            }}
          >
            <Flex align="center" gap={10} style={{ minWidth: 0 }}>
              <Checkbox
                checked={allSelected}
                indeterminate={someSelected}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) => onToggleIds(allIds, e.target.checked)}
              />
              <AppstoreOutlined style={{ color: activeGroupId === 'ALL' ? '#2563eb' : '#64748b' }} />
              <span
                style={{
                  fontSize: 13.5,
                  fontWeight: activeGroupId === 'ALL' ? 700 : 600,
                  color: activeGroupId === 'ALL' ? '#1d4ed8' : '#0f172a',
                }}
              >
                Tất cả nhóm tiêu chí
              </span>
            </Flex>
            <Tag
              color={selectedSet.size > 0 ? 'blue' : 'default'}
              style={{ margin: 0, borderRadius: 999, fontWeight: 600 }}
            >
              {selectedSet.size}/{totalCriteriaCount}
            </Tag>
          </div>

          {/* Danh sách từng nhóm tiêu chí */}
          {groupStats.map((g) => {
            const isActive = activeGroupId === g.id
            const gIds = g.items.map((c) => c.id)
            const allInGroup = g.items.length > 0 && g.selectedCount === g.items.length
            const someInGroup = g.selectedCount > 0 && g.selectedCount < g.items.length

            return (
              <div
                key={g.id}
                onClick={() => onSelectGroup(g.id)}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  cursor: 'pointer',
                  background: isActive ? '#eff6ff' : '#ffffff',
                  border: `1px solid ${isActive ? '#3b82f6' : '#eef2f6'}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  transition: 'all 0.15s ease',
                }}
              >
                <Flex align="center" gap={10} style={{ minWidth: 0, flex: 1 }}>
                  <Checkbox
                    checked={allInGroup}
                    indeterminate={someInGroup}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onToggleIds(gIds, e.target.checked)}
                  />
                  <span
                    style={{
                      fontSize: 13.5,
                      fontWeight: isActive ? 700 : 500,
                      color: isActive ? '#1d4ed8' : '#1e293b',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={g.name}
                  >
                    {g.name}
                  </span>
                </Flex>
                <Tag
                  color={allInGroup ? 'success' : g.selectedCount > 0 ? 'blue' : 'default'}
                  style={{ margin: 0, borderRadius: 999, fontWeight: 600 }}
                >
                  {g.selectedCount}/{g.items.length}
                </Tag>
              </div>
            )
          })}
        </Flex>
      </div>
    </div>
  )
})
