import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useMemo } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { SheetForm } from '@/components/data-entry/SheetForm'
import { SheetModal } from '@/components/feedback/SheetModal'
import { useNotify } from '@/components/feedback/useNotify'
import { RoleInfoSidebar } from '@/features/roles/components/RoleInfoSidebar'
import { RolePermissionMatrix } from '@/features/roles/components/RolePermissionMatrix'
import { usePermissionCatalog, useRoles, useSaveRole } from '@/features/roles/hooks/useRoles'
import type { Role } from '@/features/roles/roles.types'
import { roleSchema, type RoleFormValues } from '@/features/roles/schemas/role.schema'
import { applyFieldErrors, getErrorMessage } from '@/lib/http'
import { nextSequentialCode, toUpperSnakeCode } from '@/utils/auto-code'

const EMPTY: RoleFormValues = { code: '', name: '', description: '', permissions: [] }

export interface RoleFormModalProps {
  open: boolean
  role?: Role
  onClose: () => void
}

export function RoleFormModal({ open, role, onClose }: RoleFormModalProps) {
  const notify = useNotify()
  const save = useSaveRole()
  const catalog = usePermissionCatalog()
  const allRoles = useRoles()
  const { control, handleSubmit, reset, setError, setValue, formState } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: EMPTY,
  })

  const watchedPermissions = useWatch({ control, name: 'permissions' })
  const selectedSet = useMemo(() => new Set(watchedPermissions ?? []), [watchedPermissions])
  const existingCodes = useMemo(() => (allRoles.data ?? []).map((r) => r.code), [allRoles.data])
  const defaultCode = useMemo(() => nextSequentialCode('KSVH_ROLE', existingCodes, 2, '_'), [existingCodes])

  useEffect(() => {
    if (!open) return
    reset(
      role
        ? { code: role.code, name: role.name, description: role.description ?? '', permissions: role.permissions }
        : { ...EMPTY, code: defaultCode },
    )
  }, [open, role, defaultCode, reset])

  const watchedName = useWatch({ control, name: 'name' })
  useEffect(() => {
    if (!open || role || formState.dirtyFields.code) return
    const trimmed = (watchedName ?? '').trim()
    const generated = trimmed ? toUpperSnakeCode(trimmed, 'KSVH', 40) : defaultCode
    setValue('code', generated, { shouldValidate: false })
  }, [open, role, watchedName, defaultCode, formState.dirtyFields.code, setValue])

  const allPerms = useMemo(() => catalog.data ?? [], [catalog.data])
  const allModules = useMemo(() => Array.from(new Set(allPerms.map((p) => p.module))), [allPerms])

  const toggleCodes = (codes: readonly string[], turnOn: boolean) => {
    const next = new Set(selectedSet)
    codes.forEach((c) => (turnOn ? next.add(c) : next.delete(c)))
    setValue('permissions', [...next], { shouldDirty: true, shouldValidate: true })
  }

  const onSubmit = handleSubmit((values) =>
    save.mutate(
      { id: role?.id, body: { ...values, description: values.description || undefined } },
      {
        onSuccess: () => {
          notify.success(role ? 'Đã cập nhật vai trò' : 'Đã tạo vai trò mới')
          onClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  return (
    <SheetModal
      open={open}
      title={role ? `Sửa vai trò: ${role.name}` : 'Thêm vai trò'}
      width={1140}
      okText="Lưu"
      confirmLoading={save.isPending}
      onOk={() => void onSubmit()}
      onCancel={onClose}
    >
      <SheetForm stacked onSubmit={() => void onSubmit()}>
        <div className="sheet-split">
          <RoleInfoSidebar control={control} role={role} selectedCount={selectedSet.size} totalPerms={allPerms.length} />
          <RolePermissionMatrix
            allPerms={allPerms}
            allModules={allModules}
            selectedSet={selectedSet}
            onToggleCodes={toggleCodes}
          />
        </div>
      </SheetForm>
    </SheetModal>
  )
}
