import { COMPACT_TABLE_WIDTH, toCompactColumns, type CompactTable } from '@/components/data-display/compactColumns'
import { handleTableRowClick } from '@/utils/table-row-click'
import { withClientSort } from '@/utils/table-sort'
import { Table } from 'antd'
import { EmptyState } from '@/components/data-display/EmptyState'
import { TableCard } from '@/components/data-display/TableCard'
import { LoadingState } from '@/components/feedback/LoadingState'
import { GroupMobileCard } from '@/features/criteria/components/GroupMobileCard'
import { useGroupTableColumns } from '@/features/criteria/components/useGroupTableColumns'
import type { CriterionGroup } from '@/features/criteria/criteria.types'
import { useIsCompactTable } from '@/hooks/useIsCompactTable'
import { useIsMobile } from '@/hooks/useIsMobile'

const COMPACT: CompactTable<CriterionGroup> = {
  main: 'name',
  hide: ['index', 'code', 'companyName', 'updatedAt'],
  sub: (g) => [g.code, g.companyName].filter(Boolean).join(' · '),
  widths: { criterionCount: 138, active: 118 },
}

export interface GroupTableProps {
  groups: readonly CriterionGroup[] | undefined
  loading: boolean
  onEdit: (group: CriterionGroup) => void
  onAddCriterion: (group: CriterionGroup) => void
  onViewCriteria: (group: CriterionGroup) => void
  onDelete: (group: CriterionGroup) => void
}

export function GroupTable({
  groups,
  loading,
  onEdit,
  onAddCriterion,
  onViewCriteria,
  onDelete,
}: GroupTableProps) {
  const isMobile = useIsMobile()
  const compact = useIsCompactTable()
  const columns = useGroupTableColumns({ onEdit, onAddCriterion, onViewCriteria, onDelete })

  if (isMobile) {
    return (
      <TableCard>
        {loading && !groups?.length ? (
          <LoadingState />
        ) : !groups?.length ? (
          <EmptyState description="Chưa có nhóm tiêu chí nào" />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '4px 0' }}>
            {groups.map((g, idx) => (
              <GroupMobileCard
                key={g.id}
                group={g}
                index={idx}
                onEdit={onEdit}
                onAddCriterion={onAddCriterion}
                onViewCriteria={onViewCriteria}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </TableCard>
    )
  }

  return (
    <TableCard>
      <Table<CriterionGroup>
        rowKey="id"
        loading={loading}
        dataSource={groups as CriterionGroup[]}
        pagination={false}
        scroll={{ x: compact ? COMPACT_TABLE_WIDTH : 1440 }}
        tableLayout={compact ? 'fixed' : undefined}
        onRow={(record) => ({
          onClick: (e) => handleTableRowClick(e, () => onViewCriteria(record)),
          style: { cursor: 'pointer' },
        })}
        columns={withClientSort(compact ? toCompactColumns(columns, COMPACT) : columns)}
      />
    </TableCard>
  )
}
