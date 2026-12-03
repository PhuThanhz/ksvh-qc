import { Flex, Tag, Typography } from 'antd'
import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { StatusBadge, type BadgeTone } from '@/components/data-display/StatusBadge'
import { TableActions } from '@/components/data-display/TableActions'
import type { Employee } from '@/features/employees/employees.types'
import { PERMISSIONS } from '@/permissions'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

type ActiveKey = 'active' | 'inactive'
const ACTIVE_META: Record<ActiveKey, { label: string; tone: BadgeTone }> = {
  active: { label: 'Đang làm việc', tone: 'success' },
  inactive: { label: 'Nghỉ việc', tone: 'default' },
}

type EmployeeTableProps = Omit<DataTableProps<Employee>, 'columns' | 'rowKey'> & {
  onView: (e: Employee) => void
  onEdit: (e: Employee) => void
  onDelete: (e: Employee) => void
}

const dash = (v: string | null) => v ?? '—'

export function EmployeeTable({ onView, onEdit, onDelete, ...props }: EmployeeTableProps) {
  return (
    <DataTable<Employee>
      {...props}
      rowKey="id"
      scroll={{ x: 1100 }}
      mobileRender={(e) => (
        <MobileRecordCard
          code={<span className="code-tag--blue">{e.employeeCode}</span>}
          status={<StatusBadge status={e.active ? 'active' : 'inactive'} meta={ACTIVE_META} />}
          title={e.fullName}
          subtitle={e.jobTitle || undefined}
          onClick={() => onView(e)}
          meta={[
            { label: 'Đơn vị công tác', value: dash(e.orgUnitName), fullWidth: true },
            { label: 'Điện thoại', value: dash(e.phone) },
            { label: 'Tài khoản', value: e.username ?? 'Chưa liên kết' },
          ]}
          actions={
            <TableActions
              onView={() => onView(e)}
              onEdit={() => onEdit(e)}
              editAccess={PERMISSIONS.EMPLOYEE.MANAGE}
              onDelete={() => onDelete(e)}
              deleteAccess={PERMISSIONS.EMPLOYEE.MANAGE}
              recordName={e.fullName}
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
          title: 'Mã nhân sự',
          className: 'col-code',
          dataIndex: 'employeeCode',
          key: 'employeeCode',
          sorter: true,
          width: 120,
          render: (c: string) => <span className="code-tag--blue">{c}</span>,
        },
        {
          title: 'Họ và tên',
          dataIndex: 'fullName',
          key: 'fullName',
          sorter: true,
          width: 180,
          render: (name: string, e: Employee) => (
            <Flex vertical>
              <span className="cell-title-link" onClick={() => onView(e)}>{name}</span>
              {e.jobTitle && <Typography.Text type="secondary">{e.jobTitle}</Typography.Text>}
            </Flex>
          ),
        },
        { title: 'Đơn vị công tác', dataIndex: 'orgUnitName', width: 200, render: dash },
        {
          title: 'Liên hệ',
          key: 'contact',
          width: 170,
          render: (_: unknown, e: Employee) => (
            <Flex vertical>
              <span>{dash(e.phone)}</span>
              {e.email && <Typography.Text type="secondary">{e.email}</Typography.Text>}
            </Flex>
          ),
        },
        {
          title: 'Tài khoản liên kết',
          dataIndex: 'username',
          width: 150,
          render: (u: string | null) => (u ? <Tag>{u}</Tag> : <Typography.Text type="secondary">Chưa có</Typography.Text>),
        },
        {
          title: 'Trạng thái',
          dataIndex: 'active',
          width: 160,
          render: (active: boolean) => <StatusBadge status={active ? 'active' : 'inactive'} meta={ACTIVE_META} />,
        },
        {
          title: 'Thao tác',
          key: 'actions',
          width: actionColumnWidth(3),
          // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
          align: 'center' as const,
          render: (_: unknown, e: Employee) => (
            <TableActions
              onView={() => onView(e)}
              onEdit={() => onEdit(e)}
              editAccess={PERMISSIONS.EMPLOYEE.MANAGE}
              onDelete={() => onDelete(e)}
              deleteAccess={PERMISSIONS.EMPLOYEE.MANAGE}
              recordName={e.fullName}
            />
          ),
        },
      ]}
    />
  )
}
