import { Switch, Tooltip } from 'antd'
import { useState } from 'react'
import { FormSection } from '@/components/data-entry/FormSection'
import { SheetModal } from '@/components/feedback/SheetModal'
import { useNotify } from '@/components/feedback/useNotify'
import { rolesApi } from '@/features/roles/api/roles.api'
import { roleKeys } from '@/features/roles/api/roles.keys'
import { lockReason } from '@/features/roles/hooks/useTogglePermission'
import { moduleLabel, type PermissionInfo, type Role } from '@/features/roles/roles.types'
import { getErrorMessage } from '@/lib/http'
import { useQueryClient } from '@tanstack/react-query'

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
  const [draft, setDraft] = useState<{ code: string; ids: number[] } | null>(null)
  const [saving, setSaving] = useState(false)

  if (!permission) return null

  const initialRoleIds = roles.filter((r) => r.permissions.includes(permission.code)).map((r) => r.id)
  const selectedRoleIds = draft && draft.code === permission.code ? draft.ids : initialRoleIds

  const handleClose = () => {
    setDraft(null)
    onClose()
  }

  const toggleRole = (roleId: number, checked: boolean) => {
    const nextIds = checked
      ? [...new Set([...selectedRoleIds, roleId])]
      : selectedRoleIds.filter((id) => id !== roleId)
    setDraft({ code: permission.code, ids: nextIds })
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
      notify.success(`Đã cập nhật phân quyền "${permission.description}"`)
      handleClose()
    } catch (err) {
      notify.error(getErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <SheetModal
      open={open}
      title={permission.description}
      okText="Lưu"
      confirmLoading={saving}
      onOk={() => void handleSave()}
      onCancel={handleClose}
    >
      <FormSection title="Vai trò được phép" hint={`${moduleLabel(permission.module)} · ${permission.code}`}>
        {roles.map((role) => {
          const locked = lockReason(role, permission)
          return (
            <Tooltip key={role.id} title={locked || undefined}>
              <label className="sheet-row">
                <span className="sheet-row__text">
                  {role.name}
                  {(locked || role.description) && <small>{locked ? 'Bắt buộc, không tắt được' : role.description}</small>}
                </span>
                <Switch
                  checked={selectedRoleIds.includes(role.id)}
                  disabled={Boolean(locked)}
                  onChange={(checked) => toggleRole(role.id, checked)}
                />
              </label>
            </Tooltip>
          )
        })}
      </FormSection>
    </SheetModal>
  )
}
