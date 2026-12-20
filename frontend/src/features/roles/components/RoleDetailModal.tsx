import { BarcodeOutlined, SafetyOutlined, TeamOutlined } from '@ant-design/icons'
import { Tag } from 'antd'
import { DetailModal, type DetailField } from '@/components/feedback/DetailModal'
import type { Role } from '@/features/roles/roles.types'
import { formatDateTime } from '@/utils/format-date'

export interface RoleDetailModalProps {
  open: boolean
  role?: Role
  onClose: () => void
}

export function RoleDetailModal({ open, role, onClose }: RoleDetailModalProps) {
  if (!role) return null

  const fields: DetailField[] = [
    {
      label: `Danh sách quyền (${role.permissions?.length ?? 0})`,
      span: 2,
      value: (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, maxHeight: 200, overflowY: 'auto' }}>
          {(role.permissions ?? []).map((p) => (
            <Tag key={p}>{p}</Tag>
          ))}
        </div>
      ),
    },
  ]

  return (
    <DetailModal
      open={open}
      title="Chi tiết vai trò"
      icon={<SafetyOutlined />}
      hero={{
        avatar: <SafetyOutlined />,
        eyebrow: 'Vai trò',
        title: role.name,
        status: role.systemRole ? <Tag style={{ margin: 0 }}>Vai trò gốc</Tag> : undefined,
        description: role.description,
        chips: [
          { icon: <BarcodeOutlined />, label: role.code },
          { icon: <TeamOutlined />, label: `${role.userCount} người dùng` },
        ],
      }}
      audit={{ updatedBy: role.updatedByName, updatedAt: formatDateTime(role.updatedAt) }}
      fields={fields}
      onClose={onClose}
    />
  )
}

