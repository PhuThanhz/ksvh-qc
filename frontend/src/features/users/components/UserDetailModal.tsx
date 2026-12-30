import { ViewableAvatar } from '@/components/data-display/ViewableAvatar'
import { EditOutlined, IdcardOutlined, KeyOutlined, UserOutlined } from '@ant-design/icons'
import { Button, Space, Tag } from 'antd'
import { StatusBadge, type BadgeTone } from '@/components/data-display/StatusBadge'
import { DetailModal, type DetailField } from '@/components/feedback/DetailModal'
import type { User } from '@/features/users/users.types'
import { formatDateTime } from '@/utils/format-date'

const ACTIVE_META: Record<'active' | 'inactive', { label: string; tone: BadgeTone }> = {
  active: { label: 'Đang hoạt động', tone: 'success' },
  inactive: { label: 'Đã khoá', tone: 'default' },
}

export interface UserDetailModalProps {
  open: boolean
  user?: User
  roleName: (code: string) => string
  onClose: () => void
  onEdit?: (user: User) => void
  onResetPassword?: (user: User) => void
}

export function UserDetailModal({ open, user, roleName, onClose, onEdit, onResetPassword }: UserDetailModalProps) {
  if (!user) return null

  const fields: DetailField[] = [
    { label: 'Email', value: user.email || 'Chưa khai báo' },
    {
      label: 'Đăng nhập gần nhất',
      value: user.lastLoginAt ? (
        <Space size={8}>
          <span style={{ color: user.online ? '#17803a' : undefined }}>{user.online ? 'Đang trực tuyến' : 'Ngoại tuyến'}</span>
          <span style={{ color: 'var(--app-text-secondary)', fontSize: 13 }}>({formatDateTime(user.lastLoginAt)})</span>
        </Space>
      ) : (
        <span style={{ color: 'var(--app-text-secondary)', fontSize: 13 }}>Chưa từng đăng nhập</span>
      ),
    },
    {
      label: 'Vai trò',
      span: 2,
      value: (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {user.roles.map((r) => (
            <Tag key={r}>{roleName(r)}</Tag>
          ))}
        </div>
      ),
    },
  ]

  const extraFooter = (
    <Space key="actions">
      {onResetPassword && (
        <Button
          icon={<KeyOutlined />}
          onClick={() => {
            onClose()
            onResetPassword(user)
          }}
        >
          Đặt lại mật khẩu
        </Button>
      )}
      {onEdit && (
        <Button
          icon={<EditOutlined />}
          onClick={() => {
            onClose()
            onEdit(user)
          }}
        >
          Chỉnh sửa
        </Button>
      )}
    </Space>
  )

  return (
    <DetailModal
      open={open}
      title="Chi tiết người dùng"
      icon={<UserOutlined />}
      hero={{
        avatar: <ViewableAvatar avatarKey={user.avatarKey} name={user.fullName} className="detail-hero__person" />,
        eyebrow: 'Hồ sơ người dùng',
        title: user.fullName,
        status: <StatusBadge status={user.active ? 'active' : 'inactive'} meta={ACTIVE_META} />,
        chips: [{ icon: <IdcardOutlined />, label: user.username }],
      }}
      audit={{ createdAt: formatDateTime(user.createdAt) }}
      width={600}
      fields={fields}
      extraFooter={extraFooter}
      onClose={onClose}
    />
  )
}

