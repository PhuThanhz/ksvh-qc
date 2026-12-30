import { Flex, Tag, Typography } from 'antd'
import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { PersonCell } from '@/components/data-display/PersonCell'
import { StatusBadge, type BadgeTone } from '@/components/data-display/StatusBadge'
import { TableActions } from '@/components/data-display/TableActions'
import type { Employee } from '@/features/employees/employees.types'
import { PERMISSIONS } from '@/permissions'
import { formatDateTime } from '@/utils/format-date'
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
      scroll={{ x: 1520 }}
      onRowClick={onView}
      compact={{
        main: 'fullName',
        hide: ['index', 'employeeCode', 'orgUnitName', 'phone', 'username'],
        sub: (e) => [e.employeeCode, e.orgUnitName].filter(Boolean).join(' · '),
        widths: { active: 135, updatedAt: 165 },
      }}
      mobileRender={(e) => (
        <MobileRecordCard
          code={<span className="code-tag--blue">{e.employeeCode}</span>}
          status={<StatusBadge status={e.active ? 'active' : 'inactive'} meta={ACTIVE_META} />}
          title={<PersonCell name={e.fullName} avatarKey={e.avatarKey} subtitle={e.jobTitle} />}
          onClick={() => onView(e)}
          meta={[
            { label: 'Đơn vị công tác', value: dash(e.orgUnitName), fullWidth: true },
            { label: 'Điện thoại', value: dash(e.phone) },
            { label: 'Tài khoản', value: e.username ?? 'Chưa liên kết' },
            { label: 'Cập nhật lần cuối', value: formatDateTime(e.updatedAt) },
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
          width: 140,
          render: (c: string) => <span className="code-tag--blue">{c}</span>,
        },
        {
          title: 'Họ và tên',
          dataIndex: 'fullName',
          key: 'fullName',
          sorter: true,
          width: 300,
          render: (name: string, e: Employee) => (
            <PersonCell name={name} avatarKey={e.avatarKey} subtitle={e.jobTitle} onClick={() => onView(e)} />
          ),
        },
        { title: 'Đơn vị công tác', dataIndex: 'orgUnitName', key: 'orgUnitName', sorter: true, width: 270, render: dash },
        {
          title: 'Liên hệ',
          key: 'phone',
          sorter: true,
          width: 200,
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
          key: 'username',
          sorter: true,
          width: 175,
          render: (u: string | null) => (u ? <Tag>{u}</Tag> : <Typography.Text type="secondary">Chưa có</Typography.Text>),
        },
        {
          title: 'Trạng thái',
          dataIndex: 'active',
          key: 'active',
          sorter: true,
          width: 135,
          render: (active: boolean) => <StatusBadge status={active ? 'active' : 'inactive'} meta={ACTIVE_META} />,
        },
        { title: 'Cập nhật lần cuối', dataIndex: 'updatedAt', key: 'updatedAt', sorter: true, width: 185, render: formatDateTime },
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
