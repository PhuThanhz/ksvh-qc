import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge, type BadgeTone } from '@/components/data-display/StatusBadge'
import { TableActions } from '@/components/data-display/TableActions'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'
import type { JobTitle } from '@/features/employees/employees.types'
import { PERMISSIONS } from '@/permissions'
import { formatDateTime } from '@/utils/format-date'

const ACTIVE_META: Record<'active' | 'inactive', { label: string; tone: BadgeTone }> = {
  active: { label: 'Đang sử dụng', tone: 'success' },
  inactive: { label: 'Ngưng sử dụng', tone: 'default' },
}

type JobTitleTableProps = Omit<DataTableProps<JobTitle>, 'columns' | 'rowKey'> & {
  onEdit: (t: JobTitle) => void
  onDelete: (t: JobTitle) => void
}

export function JobTitleTable({ onEdit, onDelete, ...props }: JobTitleTableProps) {
  const status = (t: JobTitle) => <StatusBadge status={t.active ? 'active' : 'inactive'} meta={ACTIVE_META} />
  const actions = (t: JobTitle) => (
    <TableActions
      onEdit={() => onEdit(t)}
      editAccess={PERMISSIONS.EMPLOYEE.MANAGE}
      onDelete={() => onDelete(t)}
      deleteAccess={PERMISSIONS.EMPLOYEE.MANAGE}
      recordName={t.name}
    />
  )

  return (
    <DataTable<JobTitle>
      {...props}
      rowKey="id"
      scroll={{ x: 945 }}
      compact={{ main: 'name', hide: ['index', 'code'], sub: (t) => t.code, widths: { employeeCount: 115, active: 140, updatedAt: 165 } }}
      mobileRender={(t) => (
        <MobileRecordCard
          code={<span className="code-tag--blue">{t.code}</span>}
          status={status(t)}
          title={t.name}
          meta={[
            { label: 'Nhân viên', value: t.employeeCount },
            { label: 'Cập nhật lần cuối', value: formatDateTime(t.updatedAt) },
          ]}
          actions={actions(t)}
        />
      )}
      columns={[
        {
          title: '#',
          key: 'index',
          width: 56,
          align: 'center',
          render: (_: unknown, __: unknown, index: number) =>
            (props.params?.page ?? 0) * (props.params?.size ?? 20) + index + 1,
        },
        {
          title: 'Mã',
          dataIndex: 'code',
          key: 'code',
          sorter: true,
          width: 130,
          className: 'col-code',
          render: (code: string) => <span className="code-tag--blue">{code}</span>,
        },
        { title: 'Chức danh', dataIndex: 'name', key: 'name', sorter: true, width: 240 },
        { title: 'Nhân viên', dataIndex: 'employeeCount', key: 'employeeCount', sorter: true, width: 130, align: 'center' },
        { title: 'Trạng thái', key: 'active', sorter: true, width: 160, render: (_: unknown, t: JobTitle) => status(t) },
        { title: 'Cập nhật lần cuối', dataIndex: 'updatedAt', key: 'updatedAt', sorter: true, width: 185, render: formatDateTime },
        {
          title: 'Thao tác',
          key: 'actions',
          width: actionColumnWidth(2),
          className: 'col-actions',
          align: 'center',
          render: (_: unknown, t: JobTitle) => actions(t),
        },
      ]}
    />
  )
}
