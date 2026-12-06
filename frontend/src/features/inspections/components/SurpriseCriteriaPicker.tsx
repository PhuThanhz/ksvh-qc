import { CheckOutlined, CloseOutlined, SearchOutlined } from '@ant-design/icons'
import { Button, Empty, Flex, Input, Spin, Tag } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'
import { useCriteriaList } from '@/features/criteria/hooks/useCriteria'
import { SurpriseCriteriaGroupItem } from './SurpriseCriteriaGroupItem'

export interface SurpriseCriteriaPickerProps {
  groups: CriterionGroup[]
  selectedGroupIds?: number[]
  selectedCriterionIds?: number[]
  onChange: (criterionIds: number[], topicGroupIds: number[]) => void
}

/**
 * Bộ chọn phạm vi kiểm tra đột xuất:
 * Hiển thị từng nhóm chuyên đề và các tiêu chí nhỏ bên trong.
 */
export function SurpriseCriteriaPicker({
  groups,
  selectedGroupIds = [],
  selectedCriterionIds = [],
  onChange,
}: SurpriseCriteriaPickerProps) {
  const [keyword, setKeyword] = useState('')
  const [manualExpanded, setManualExpanded] = useState<Record<number, boolean>>({})

  const { data: criteriaData, isLoading } = useCriteriaList({
    page: 0,
    size: 500,
    active: true,
  })

  const allCriteria = useMemo(() => criteriaData?.items ?? [], [criteriaData?.items])
  const activeGroups = useMemo(() => groups.filter((g) => g.active), [groups])

  useEffect(() => {
    if (selectedCriterionIds.length === 0 && selectedGroupIds.length > 0 && allCriteria.length > 0) {
      const gSet = new Set(selectedGroupIds)
      const matched = allCriteria.filter((c) => c.groupId && gSet.has(c.groupId)).map((c) => c.id)
      if (matched.length > 0) {
        onChange(matched, selectedGroupIds)
      }
    }
  }, [allCriteria, selectedGroupIds, selectedCriterionIds, onChange])

  const criteriaByGroup = useMemo(() => {
    const map = new Map<number, Criterion[]>()
    for (const c of allCriteria) {
      if (!c.groupId) continue
      const list = map.get(c.groupId) ?? []
      list.push(c)
      map.set(c.groupId, list)
    }
    return map
  }, [allCriteria])

  const filteredCriteriaByGroup = useMemo(() => {
    const q = keyword.trim().toLowerCase()
    const map = new Map<number, Criterion[]>()
    for (const g of activeGroups) {
      const list = criteriaByGroup.get(g.id) ?? []
      map.set(
        g.id,
        !q
          ? list
          : list.filter(
              (c) =>
                c.code.toLowerCase().includes(q) ||
                c.name.toLowerCase().includes(q) ||
                (c.checkMethod && c.checkMethod.toLowerCase().includes(q)),
            ),
      )
    }
    return map
  }, [activeGroups, criteriaByGroup, keyword])

  const selectedSet = useMemo(() => new Set(selectedCriterionIds), [selectedCriterionIds])
  const hasKeyword = Boolean(keyword.trim())

  const isGroupExpanded = (groupId: number) => {
    if (hasKeyword) return true
    if (manualExpanded[groupId] !== undefined) return manualExpanded[groupId]
    const gCrits = criteriaByGroup.get(groupId) ?? []
    return gCrits.some((c) => selectedSet.has(c.id))
  }

  const anyExpanded = activeGroups.some((g) => isGroupExpanded(g.id))

  const emitSelection = (nextSet: Set<number>) => {
    const nextCriterionIds = Array.from(nextSet)
    const nextGroupIds = activeGroups
      .filter((g) => (criteriaByGroup.get(g.id) ?? []).some((c) => nextSet.has(c.id)))
      .map((g) => g.id)
    onChange(nextCriterionIds, nextGroupIds)
  }

  const toggleCriterion = (criterionId: number) => {
    const nextSet = new Set(selectedSet)
    if (nextSet.has(criterionId)) nextSet.delete(criterionId)
    else nextSet.add(criterionId)
    emitSelection(nextSet)
  }

  const toggleGroup = (groupId: number, checkAll: boolean) => {
    const gCrits = criteriaByGroup.get(groupId) ?? []
    const nextSet = new Set(selectedSet)
    for (const c of gCrits) {
      if (checkAll) nextSet.add(c.id)
      else nextSet.delete(c.id)
    }
    emitSelection(nextSet)
  }

  const expandAll = (open: boolean) => {
    const next: Record<number, boolean> = {}
    for (const g of activeGroups) next[g.id] = open
    setManualExpanded(next)
  }

  return (
    <div
      style={{
        borderRadius: 14,
        border: '1px solid rgba(15, 23, 42, 0.12)',
        background: '#ffffff',
        overflow: 'hidden',
        boxShadow: '0 2px 8px -2px rgba(15, 23, 42, 0.05)',
      }}
    >
      <div
        style={{
          padding: '12px 16px',
          background: '#f8fafc',
          borderBottom: '1px solid rgba(15, 23, 42, 0.08)',
        }}
      >
        <Flex justify="space-between" align="center" wrap="wrap" gap={10}>
          <Input
            className="responsive-picker-search"
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            placeholder="Tìm theo mã hoặc tên tiêu chí kiểm soát..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
            style={{ width: 280, borderRadius: 8 }}
          />
          <Flex align="center" gap={8} wrap="wrap">
            <Button
              size="small"
              htmlType="button"
              onClick={() => onChange(allCriteria.map((c) => c.id), activeGroups.map((g) => g.id))}
              icon={<CheckOutlined />}
            >
              Chọn tất cả ({allCriteria.length})
            </Button>
            <Button size="small" htmlType="button" onClick={() => onChange([], [])} icon={<CloseOutlined />}>
              Bỏ chọn tất cả
            </Button>
            <Button size="small" type="text" htmlType="button" onClick={() => expandAll(!anyExpanded)}>
              {anyExpanded ? 'Thu gọn' : 'Mở rộng tất cả'}
            </Button>
            <Tag
              style={{
                margin: 0,
                padding: '2px 8px',
                borderRadius: 999,
                fontWeight: 600,
                fontSize: 12,
                color: selectedSet.size > 0 ? '#0f172a' : '#64748b',
                background: selectedSet.size > 0 ? '#e2e8f0' : '#f1f5f9',
                border: 'none',
              }}
            >
              Đã chọn: {selectedSet.size} / {allCriteria.length} tiêu chí
            </Tag>
          </Flex>
        </Flex>
      </div>

      <div style={{ maxHeight: 420, overflowY: 'auto', padding: '10px 14px' }}>
        {isLoading ? (
          <Flex justify="center" align="center" style={{ padding: 40 }}>
            <Spin tip="Đang tải danh mục tiêu chí..." />
          </Flex>
        ) : activeGroups.length === 0 ? (
          <Empty description="Không có nhóm tiêu chí nào" />
        ) : (
          <Flex vertical gap={10}>
            {activeGroups.map((group) => {
              const allGroupCriteria = criteriaByGroup.get(group.id) ?? []
              if (allGroupCriteria.length === 0 && hasKeyword) return null
              const expanded = isGroupExpanded(group.id)
              return (
                <SurpriseCriteriaGroupItem
                  key={group.id}
                  group={group}
                  allGroupCriteria={allGroupCriteria}
                  visibleCriteria={filteredCriteriaByGroup.get(group.id) ?? []}
                  selectedSet={selectedSet}
                  isExpanded={expanded}
                  hasKeyword={hasKeyword}
                  onToggleExpand={() =>
                    setManualExpanded((prev) => ({ ...prev, [group.id]: !expanded }))
                  }
                  onToggleGroup={(checked) => toggleGroup(group.id, checked)}
                  onToggleCriterion={toggleCriterion}
                />
              )
            })}
          </Flex>
        )}
      </div>
    </div>
  )
}
