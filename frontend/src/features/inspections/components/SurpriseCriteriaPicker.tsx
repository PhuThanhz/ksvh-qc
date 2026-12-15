import { SearchOutlined } from '@ant-design/icons'
import { Button, Checkbox, Empty, Flex, Input, Spin } from 'antd'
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
    <div className="surprise-picker">
      <div className="sheet-tools template-pane__tools">
        <Checkbox
          checked={allCriteria.length > 0 && selectedSet.size === allCriteria.length}
          indeterminate={selectedSet.size > 0 && selectedSet.size < allCriteria.length}
          onChange={(e) =>
            e.target.checked ? onChange(allCriteria.map((c) => c.id), activeGroups.map((g) => g.id)) : onChange([], [])
          }
        >
          {selectedSet.size}/{allCriteria.length}
        </Checkbox>
        <Input
          allowClear
          className="sheet-tools__search"
          prefix={<SearchOutlined />}
          placeholder="Tìm tiêu chí"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <Button type="link" onClick={() => expandAll(!anyExpanded)}>
          {anyExpanded ? 'Thu gọn' : 'Mở tất cả'}
        </Button>
      </div>

      <div className="surprise-picker__list">
        {isLoading ? (
          <Flex justify="center" align="center" style={{ padding: 40 }}>
            <Spin description="Đang tải danh mục tiêu chí..." />
          </Flex>
        ) : activeGroups.length === 0 ? (
          <Empty description="Không có nhóm tiêu chí nào" />
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  )
}
