import { KeyOutlined } from '@ant-design/icons'
import { Space, Tag, Tooltip, Typography } from 'antd'
import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { PersonCell } from '@/components/data-display/PersonCell'
import { StatusBadge, type BadgeTone } from '@/components/data-display/StatusBadge'
import { ActionButton, TableActions } from '@/components/data-display/TableActions'
import type { User } from '@/features/users/users.types'
import { PERMISSIONS } from '@/permissions'
import { formatDateTime } from '@/utils/format-date'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

type ActiveKey = 'active' | 'inactive'
const ACTIVE_META: Record<ActiveKey, { label: string; tone: BadgeTone }> = {
  active: { label: 'Đang hoạt động', tone: 'success' },
  inactive: { label: 'Đã khoá', tone: 'default' },
}

type UserTableProps = Omit<DataTableProps<User>, 'columns' | 'rowKey'> & {
  roleName: (code: string) => string
  onView: (user: User) => void
  onEdit: (user: User) => void
  onDelete: (user: User) => void
  onResetPassword: (user: User) => void
}

/** Bỏ phần chú thích trong ngoặc ở tên, vd "Minh (Admin)". */
const displayName = (u: User) => u.fullName?.replace(/\s*\(.*?\)/g, '') || u.username

export function UserTable({ roleName, onView, onEdit, onDelete, onResetPassword, ...props }: UserTableProps) {
  return (
    <DataTable<User>
      {...props}
      rowKey="id"
      scroll={{ x: 1510 }}
      compact={{
        main: 'fullName',
        hide: ['index', 'username', 'email', 'lastLoginAt', 'updatedAt'],
        sub: (u) => [u.username, u.online ? 'Đang trực tuyến' : null].filter(Boolean).join(' · '),
        widths: { roles: 200, active: 150 },
      }}
      mobileRender={(u) => (
        <MobileRecordCard
          code={<span className="code-tag--blue">{u.username}</span>}
          status={<StatusBadge status={u.active ? 'active' : 'inactive'} meta={ACTIVE_META} />}
          title={<PersonCell name={displayName(u)} avatarKey={u.avatarKey} />}
          onClick={() => onView(u)}
          meta={[
            {
              label: 'Vai trò',
              fullWidth: true,
              value: (
                <Space size={4} wrap>
                  {u.roles.map((r) => (
                    <Tag key={r} style={{ margin: 0 }}>
                      {roleName(r)}
                    </Tag>
                  ))}
                </Space>
              ),
            },
            { label: 'Trạng thái kết nối', value: u.online ? 'Đang trực tuyến' : 'Ngoại tuyến' },
            { label: 'Đăng nhập gần nhất', value: u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Chưa đăng nhập' },
            { label: 'Cập nhật lần cuối', value: formatDateTime(u.updatedAt) },
          ]}
          actions={
            <TableActions
              onView={() => onView(u)}
              onEdit={() => onEdit(u)}
              editAccess={PERMISSIONS.USER.MANAGE}
              onDelete={() => onDelete(u)}
              deleteAccess={PERMISSIONS.USER.MANAGE}
              recordName={u.fullName}
              extra={
                <ActionButton
                  tone="edit"
                  icon={<KeyOutlined />}
                  tooltip="Đặt lại mật khẩu"
                  ariaLabel={`Đặt lại mật khẩu ${u.fullName}`}
                  onClick={() => onResetPassword(u)}
                />
              }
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
        { title: 'Tên đăng nhập', dataIndex: 'username', key: 'username', sorter: true, width: 160, render: (u: string) => <span className="code-tag--blue">{u}</span> },
        {
          title: 'Họ và tên',
          dataIndex: 'fullName',
          key: 'fullName',
          sorter: true,
          width: 285,
          render: (_: unknown, u: User) => <PersonCell name={displayName(u)} avatarKey={u.avatarKey} onClick={() => onEdit(u)} />,
        },
        {
          title: 'Email',
          dataIndex: 'email',
          key: 'email',
          sorter: true,
          width: 170,
          ellipsis: true,
          render: (email?: string) => email || <span style={{ color: '#94a3b8' }}>Chưa có</span>,
        },
        {
          title: 'Vai trò người dùng',
          dataIndex: 'roles',
          key: 'roles',
          sorter: true,
          width: 220,
          render: (roles: User['roles']) => (
            // Nhiều vai trò: hiện vai trò đầu và "+n", rê chuột xem đủ, để mọi hàng cao bằng nhau
            <Space size={4}>
              {roles.slice(0, 1).map((r) => <Tag key={r}>{roleName(r)}</Tag>)}
              {roles.length > 1 && (
                <Tooltip title={roles.map(roleName).join(', ')}>
                  <Tag>+{roles.length - 1}</Tag>
                </Tooltip>
              )}
            </Space>
          ),
        },
        {
          title: 'Trạng thái',
          dataIndex: 'active',
          key: 'active',
          sorter: true,
          width: 165,
          render: (active: boolean) => <StatusBadge status={active ? 'active' : 'inactive'} meta={ACTIVE_META} />,
        },
        {
          title: 'Đăng nhập gần nhất',
          dataIndex: 'lastLoginAt',
          key: 'lastLoginAt',
          sorter: true,
          width: 180,
          render: (_: unknown, u: User) => {
            if (u.online) {
              return (
                <div>
                  <span style={{ fontWeight: 600, color: '#17803a' }}>Đang trực tuyến</span>
                  {u.lastLoginAt && (
                    <div style={{ fontSize: 11, color: 'var(--app-text-secondary)', marginTop: 2 }}>
                      {formatDateTime(u.lastLoginAt)}
                    </div>
                  )}
                </div>
              )
            }
            if (u.lastLoginAt) {
              return (
                <div>
                  <span style={{ fontSize: 13, color: 'var(--app-text)' }}>{formatDateTime(u.lastLoginAt)}</span>
                  <div style={{ fontSize: 11, color: 'var(--app-text-secondary)', marginTop: 2 }}>Ngoại tuyến</div>
                </div>
              )
            }
            return <Typography.Text type="secondary" style={{ fontSize: 12 }}>Chưa đăng nhập</Typography.Text>
          },
        },
        { title: 'Cập nhật lần cuối', dataIndex: 'updatedAt', key: 'updatedAt', sorter: true, width: 185, render: formatDateTime },
        {
          title: 'Thao tác',
          key: 'actions',
          width: actionColumnWidth(4),
          // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
          align: 'center' as const,
          render: (_: unknown, u: User) => (
            <TableActions
              onView={() => onView(u)}
              onEdit={() => onEdit(u)}
              editAccess={PERMISSIONS.USER.MANAGE}
              onDelete={() => onDelete(u)}
              deleteAccess={PERMISSIONS.USER.MANAGE}
              recordName={u.fullName}
              extra={
                <ActionButton
                  tone="edit"
                  icon={<KeyOutlined />}
                  tooltip="Đặt lại mật khẩu"
                  ariaLabel={`Đặt lại mật khẩu cho ${u.username}`}
                  onClick={() => onResetPassword(u)}
                />
              }
            />
          ),
        },
      ]}
    />
  )
}
