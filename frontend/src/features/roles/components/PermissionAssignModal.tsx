import { LockOutlined } from '@ant-design/icons'
import { useQueryClient } from '@tanstack/react-query'
import { Checkbox, Flex, Modal, Space, Tag, Tooltip, Typography } from 'antd'
import { useMemo, useState } from 'react'
import { useNotify } from '@/components/feedback/useNotify'
import { rolesApi } from '@/features/roles/api/roles.api'
import { roleKeys } from '@/features/roles/api/roles.keys'
import { lockReason } from '@/features/roles/hooks/useTogglePermission'
import { moduleLabel, type PermissionInfo, type Role } from '@/features/roles/roles.types'
import { getErrorMessage } from '@/lib/http'

export interface PermissionAssignModalProps {
  open: boolean
  permission?: PermissionInfo
  roles: readonly Role[]
  onClose: () => void
}

/** Modal sửa các vai trò được cấp một quyền cụ thể. */
export function PermissionAssignModal({
  open,
  permission,
  roles,
  onClose,
}: PermissionAssignModalProps) {
  const notify = useNotify()
  const qc = useQueryClient()
  const [userSelectedRoleIds, setUserSelectedRoleIds] = useState<number[] | null>(null)
  const [saving, setSaving] = useState(false)

  const initialRoleIds = useMemo(
    () => (permission ? roles.filter((r) => r.permissions.includes(permission.code)).map((r) => r.id) : []),
    [permission, roles],
  )

  const selectedRoleIds = userSelectedRoleIds ?? initialRoleIds

  if (!permission) return null

  const handleClose = () => {
    setUserSelectedRoleIds(null)
    onClose()
  }

  const toggleRole = (roleId: number, checked: boolean) => {
    setUserSelectedRoleIds((prev) => {
      const current = prev ?? initialRoleIds
      return checked ? [...new Set([...current, roleId])] : current.filter((id) => id !== roleId)
    })
  }

  const handleSave = async () => {
    const selectedSet = new Set(selectedRoleIds)
    const changedRoles = roles.filter((r) => {
      const hasPerm = r.permissions.includes(permission.code)
      const shouldHavePerm = selectedSet.has(r.id)
      return hasPerm !== shouldHavePerm && !lockReason(r, permission)
    })

    if (changedRoles.length === 0) {
      handleClose()
      return
    }

    setSaving(true)
    try {
      await Promise.all(
        changedRoles.map((r) => {
          const shouldHavePerm = selectedSet.has(r.id)
          const nextPermissions = shouldHavePerm
            ? [...new Set([...r.permissions, permission.code])]
            : r.permissions.filter((c) => c !== permission.code)

          return rolesApi.update(r.id, {
            code: r.code,
            name: r.name,
            description: r.description ?? undefined,
            permissions: nextPermissions,
          })
        }),
      )
      await qc.invalidateQueries({ queryKey: roleKeys.all })
      notify.success(`Đã cập nhật phân quyền cho "${permission.description || permission.code}"`)
      handleClose()
    } catch (err) {
      notify.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      title={
        <Space direction="vertical" size={2}>
          <Typography.Text strong style={{ fontSize: 16 }}>
            Phân quyền theo vai trò
          </Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            Chọn những vai trò được phép thực hiện hành động này.
          </Typography.Text>
        </Space>
      }
      okText="Lưu thay đổi"
      cancelText="Huỷ"
      confirmLoading={saving}
      onOk={() => void handleSave()}
      onCancel={handleClose}
      destroyOnClose
      width={560}
    >
      <div
        style={{
          padding: '12px 16px',
          background: '#f8fafc',
          borderRadius: 8,
          marginBottom: 16,
          marginTop: 8,
          border: '1px solid #e2e8f0',
        }}
      >
        <Flex justify="space-between" align="center" style={{ marginBottom: 6 }}>
          <Tag color="blue" style={{ fontFamily: 'monospace', fontWeight: 600 }}>
            {permission.code}
          </Tag>
          <Tag>{moduleLabel(permission.module)}</Tag>
        </Flex>
        <Typography.Text>{permission.description || '(Không có mô tả)'}</Typography.Text>
      </div>

      <Typography.Title level={5} style={{ fontSize: 13, textTransform: 'uppercase', color: '#64748b' }}>
        Danh sách vai trò ({roles.length})
      </Typography.Title>

      <Flex vertical gap={8} style={{ maxHeight: 320, overflowY: 'auto', paddingRight: 4 }}>
        {roles.map((r) => {
          const checked = selectedRoleIds.includes(r.id)
          const lock = lockReason(r, permission)
          const disabled = Boolean(lock)

          const item = (
            <div
              key={r.id}
              onClick={() => !disabled && toggleRole(r.id, !checked)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '8px 12px',
                borderRadius: 6,
                border: '1px solid #f1f5f9',
                background: checked ? '#f0fdf4' : '#ffffff',
                cursor: disabled ? 'not-allowed' : 'pointer',
                opacity: disabled ? 0.75 : 1,
              }}
            >
              <Checkbox
                checked={checked}
                disabled={disabled}
                onChange={(e) => toggleRole(r.id, e.target.checked)}
              >
                <Typography.Text strong={checked}>{r.name}</Typography.Text>
                <Typography.Text type="secondary" style={{ marginLeft: 8, fontSize: 12 }}>
                  ({r.code})
                </Typography.Text>
              </Checkbox>
              {lock && (
                <Tag icon={<LockOutlined />} color="default" style={{ fontSize: 11 }}>
                  Mặc định
                </Tag>
              )}
            </div>
          )

          return lock ? (
            <Tooltip key={r.id} title={lock}>
              {item}
            </Tooltip>
          ) : (
            item
          )
        })}
      </Flex>
    </Modal>
  )
}
