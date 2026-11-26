import {
  CheckOutlined,
  CloseOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import { Button, Empty, Flex, Input, Spin, Tag } from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Criterion, CriterionGroup } from '@/features/criteria/criteria.types'
import { useCriteriaList } from '@/features/criteria/hooks/useCriteria'
import { SurpriseCriteriaGroupItem } from '@/features/inspections/components/SurpriseCriteriaGroupItem'

export interface SurpriseCriteriaPickerProps {
  groups: CriterionGroup[]
  selectedGroupIds?: number[]
  selectedCriterionIds?: number[]
  onChange: (criterionIds: number[], topicGroupIds: number[]) => void
}

/**
 * Bộ chọn phạm vi kiểm tra đột xuất chuẩn Apple:
 * Hiển thị rõ ràng từng nhóm chuyên đề VÀ toàn bộ các tiêu chí nhỏ bên trong.
 * Cho phép chọn nhanh theo cả nhóm hoặc tích chọn chi tiết từng tiêu chí con.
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

  // Nếu ban đầu truyền vào selectedGroupIds mà selectedCriterionIds rỗng thì tự động tích chọn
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
      if (!q) {
        map.set(g.id, list)
      } else {
        const matched = list.filter(
          (c) =>
            c.code.toLowerCase().includes(q) ||
            c.name.toLowerCase().includes(q) ||
            (c.checkMethod && c.checkMethod.toLowerCase().includes(q)),
        )
        map.set(g.id, matched)
      }
    }
    return map
  }, [activeGroups, criteriaByGroup, keyword])

  const selectedSet = useMemo(() => new Set(selectedCriterionIds), [selectedCriterionIds])

  const toggleCriterion = useCallback(
    (criterionId: number) => {
      const nextSet = new Set(selectedSet)
      if (nextSet.has(criterionId)) {
        nextSet.delete(criterionId)
      } else {
        nextSet.add(criterionId)
      }
      const nextCriterionIds = Array.from(nextSet)
      const nextGroupIds = activeGroups
        .filter((g) => {
          const gCrits = criteriaByGroup.get(g.id) ?? []
          return gCrits.some((c) => nextSet.has(c.id))
        })
        .map((g) => g.id)

      onChange(nextCriterionIds, nextGroupIds)
    },
    [selectedSet, activeGroups, criteriaByGroup, onChange],
  )

  const toggleGroup = useCallback(
    (groupId: number, checkAll: boolean) => {
      const gCrits = criteriaByGroup.get(groupId) ?? []
      const gCritIds = gCrits.map((c) => c.id)
      const nextSet = new Set(selectedSet)

      if (checkAll) {
        for (const id of gCritIds) nextSet.add(id)
      } else {
        for (const id of gCritIds) nextSet.delete(id)
      }

      const nextCriterionIds = Array.from(nextSet)
      const nextGroupIds = activeGroups
        .filter((g) => {
          const crits = criteriaByGroup.get(g.id) ?? []
          return crits.some((c) => nextSet.has(c.id))
        })
        .map((g) => g.id)

      onChange(nextCriterionIds, nextGroupIds)
    },
    [selectedSet, criteriaByGroup, activeGroups, onChange],
  )

  const selectAll = () => {
    onChange(allCriteria.map((c) => c.id), activeGroups.map((g) => g.id))
  }

  const clearAll = () => onChange([], [])

  const toggleExpand = useCallback((groupId: number) => {
    setManualExpanded((prev) => ({ ...prev, [groupId]: !prev[groupId] }))
  }, [])

  const expandAll = (open: boolean) => {
    const next: Record<number, boolean> = {}
    for (const g of activeGroups) next[g.id] = open
    setManualExpanded(next)
  }

  const isAnyExpanded = useMemo(
    () => activeGroups.some((g) => manualExpanded[g.id] ?? (keyword.trim() !== '' || (criteriaByGroup.get(g.id) ?? []).some((c) => selectedSet.has(c.id)))),
    [activeGroups, manualExpanded, keyword, criteriaByGroup, selectedSet],
  )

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
      <div style={{ padding: '12px 16px', background: '#f8fafc', borderBottom: '1px solid rgba(15, 23, 42, 0.08)' }}>
        <Flex justify="space-between" align="center" wrap="wrap" gap={10}>
          <Input
            prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
            placeholder="Tìm theo mã hoặc tên tiêu chí kiểm soát..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            allowClear
            style={{ width: 280, borderRadius: 8 }}
          />

          <Flex align="center" gap={8} wrap="wrap">
            <Button size="small" htmlType="button" onClick={selectAll} icon={<CheckOutlined />}>
              Chọn tất cả ({allCriteria.length})
            </Button>
            <Button size="small" htmlType="button" onClick={clearAll} icon={<CloseOutlined />}>
              Bỏ chọn tất cả
            </Button>
            <Button size="small" type="text" htmlType="button" onClick={() => expandAll(!isAnyExpanded)}>
              {isAnyExpanded ? 'Thu gọn' : 'Mở rộng tất cả'}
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
              const groupCriteria = filteredCriteriaByGroup.get(group.id) ?? []
              const hasSelected = allGroupCriteria.some((c) => selectedSet.has(c.id))
              const isExpanded = manualExpanded[group.id] ?? (hasSelected || Boolean(keyword.trim()))

              return (
                <SurpriseCriteriaGroupItem
                  key={group.id}
                  group={group}
                  isExpanded={isExpanded}
                  groupCriteria={groupCriteria}
                  allGroupCriteria={allGroupCriteria}
                  selectedSet={selectedSet}
                  keyword={keyword}
                  onToggleExpand={toggleExpand}
                  onToggleGroup={toggleGroup}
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
