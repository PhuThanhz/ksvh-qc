import { Flex, Typography } from 'antd'
import { ClampText } from '@/components/data-display/ClampText'
import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { TableActions } from '@/components/data-display/TableActions'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import type { Criterion } from '@/features/criteria/criteria.types'
import { PERMISSIONS } from '@/permissions'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

const ACTIVE_META = {
  active: { label: 'Đang dùng', tone: 'success' as const },
  inactive: { label: 'Ngưng', tone: 'default' as const },
}

type Props = Omit<DataTableProps<Criterion>, 'columns' | 'rowKey'> & {
  onView: (c: Criterion) => void
  onEdit: (c: Criterion) => void
  onDelete: (c: Criterion) => void
  onFilterGroup?: (groupId: number) => void
  onFilterTemplate?: (templateId: number) => void
}

export function CriterionTable({ onView, onEdit, onDelete, onFilterGroup, onFilterTemplate: _onFilterTemplate, ...props }: Props) {
  return (
    <DataTable<Criterion>
      {...props}
      rowKey="id"
      scroll={{ x: 1640 }}
      mobileRender={(c) => (
        <MobileRecordCard
          code={<span className="code-tag--blue">{c.code}</span>}
          status={<StatusBadge status={c.active ? 'active' : 'inactive'} meta={ACTIVE_META} />}
          title={c.name}
          subtitle={c.checkMethod || undefined}
          onClick={() => onView(c)}
          meta={[
            { label: 'Nhóm tiêu chí', value: c.groupName },
            { label: 'Mức độ ảnh hưởng', value: <ImpactTag value={c.baseImpact} /> },
          ]}
          actions={
            <TableActions
              onView={() => onView(c)}
              onEdit={() => onEdit(c)}
              editAccess={PERMISSIONS.CRITERIA.MANAGE}
              onDelete={() => onDelete(c)}
              deleteAccess={PERMISSIONS.CRITERIA.MANAGE}
              recordName={c.name}
            />
          }
        />
      )}
      columns={[
        {
          title: '#',
          key: 'index',
          width: 56,
          align: 'center',
          render: (_: unknown, __: unknown, index: number) =>
            ((props.params?.page ?? 0) * (props.params?.size ?? 20)) + index + 1,
        },
        {
          title: 'Mã tiêu chí',
          className: 'col-code',
          dataIndex: 'code',
          key: 'code',
          sorter: true,
          width: 160,
          render: (code: string) => <span className="code-tag--blue">{code}</span>,
        },
        {
          title: 'Nhóm tiêu chí',
          dataIndex: 'groupName',
          key: 'groupName',
          sorter: true,
          width: 510,
          render: (groupName: string, c: Criterion) => (
            <ClampText
              className={onFilterGroup ? 'cell-filter-link' : undefined}
              minWidth={160}
              text={groupName}
              onClick={onFilterGroup ? () => onFilterGroup(c.groupId) : undefined}
            />
          ),
        },
        {
          title: 'Nội dung tiêu chí kiểm soát',
          dataIndex: 'name',
          key: 'name',
          sorter: true,
          width: 480,
          render: (name: string, c: Criterion) => (
            // width 0 + minWidth 100%: dòng phụ dài không kéo giãn cột, chừa chỗ cho Ảnh hưởng và Trạng thái.
            <Flex vertical style={{ width: 0, minWidth: '100%' }}>
              <span className="cell-title-link" onClick={() => onView(c)}>
                {name}
              </span>
              {c.checkMethod && (
                <Typography.Text type="secondary" ellipsis={{ tooltip: c.checkMethod }}>
                  {c.checkMethod}
                </Typography.Text>
              )}
            </Flex>
          ),
        },
        { title: 'Ảnh hưởng', dataIndex: 'baseImpact', key: 'baseImpact', sorter: true, width: 130, render: (v: number) => <ImpactTag value={v} /> },
        {
          title: 'Trạng thái',
          dataIndex: 'active',
          key: 'active',
          sorter: true,
          width: 140,
          render: (a: boolean) => <StatusBadge status={a ? 'active' : 'inactive'} meta={ACTIVE_META} />,
        },
        {
          title: 'Thao tác',
          key: 'actions',
          width: actionColumnWidth(3),
          // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
          className: 'col-actions',
          align: 'center' as const,
          render: (_: unknown, c: Criterion) => (
            <TableActions
              onView={() => onView(c)}
              onEdit={() => onEdit(c)}
              editAccess={PERMISSIONS.CRITERIA.MANAGE}
              onDelete={() => onDelete(c)}
              deleteAccess={PERMISSIONS.CRITERIA.MANAGE}
              recordName={c.name}
            />
          ),
        },
      ]}
    />
  )
}
