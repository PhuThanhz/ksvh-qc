import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { TableActions } from '@/components/data-display/TableActions'
import { ActiveBadge } from '@/features/organizations/components/ActiveBadge'
import type { Company } from '@/features/organizations/organizations.types'
import { PERMISSIONS } from '@/permissions'
import { formatDateTime } from '@/utils/format-date'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

type CompanyTableProps = Omit<DataTableProps<Company>, 'columns' | 'rowKey'> & {
  onView: (company: Company) => void
  onEdit: (company: Company) => void
  onDelete: (company: Company) => void
}

export function CompanyTable({ onView, onEdit, onDelete, ...props }: CompanyTableProps) {
  return (
    <DataTable<Company>
      {...props}
      rowKey="id"
      scroll={{ x: 1275 }}
      compact={{ main: 'name', hide: ['index', 'code'], sub: (c) => c.code, widths: { active: 185, updatedAt: 165 } }}
      columns={[
        {
          title: '#',
          key: 'index',
          width: 60,
          align: 'center',
          render: (_: unknown, __: unknown, index: number) =>
            ((props.params?.page ?? 0) * (props.params?.size ?? 20)) + index + 1,
        },
        { title: 'Mã công ty', dataIndex: 'code', key: 'code', sorter: true, width: 155, className: 'col-code', render: (code: string) => <span className="code-tag--blue">{code}</span> },
        {
          title: 'Tên công ty',
          dataIndex: 'name',
          key: 'name',
          sorter: true,
          width: 525,
          render: (name: string, row: Company) => (
            <div className="company-name">
              <span className="cell-title-link" title={name} onClick={() => onView(row)}>{name}</span>
              <span className="company-name__en" title={row.englishName || undefined}>{row.englishName || '—'}</span>
            </div>
          ),
        },
        { title: 'Trạng thái hoạt động', dataIndex: 'active', key: 'active', sorter: true, width: 200, render: (active: boolean) => <ActiveBadge active={active} /> },
        { title: 'Cập nhật lần cuối', dataIndex: 'updatedAt', key: 'updatedAt', sorter: true, width: 185, render: formatDateTime },
        {
          title: 'Thao tác',
          key: 'actions',
          width: actionColumnWidth(3),
          // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
          align: 'center' as const,
          render: (_: unknown, row: Company) => (
            <TableActions
              onView={() => onView(row)}
              onEdit={() => onEdit(row)}
              editAccess={PERMISSIONS.ORGANIZATION.MANAGE}
              onDelete={() => onDelete(row)}
              deleteAccess={PERMISSIONS.ORGANIZATION.MANAGE}
              recordName={row.name}
            />
          ),
        },
      ]}
    />
  )
}
