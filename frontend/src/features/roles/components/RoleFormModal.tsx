import { MenuFoldOutlined, MenuUnfoldOutlined, SafetyOutlined } from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Flex, Form, Modal, Typography } from 'antd'
import { useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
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
  const [hideInfo, setHideInfo] = useState(false)

  const handleClose = () => {
    setHideInfo(false)
    onClose()
  }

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
          handleClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    ),
  )

  return (
    <Modal
      open={open}
      title={
        <Flex align="center" justify="space-between" wrap gap={8} style={{ paddingRight: 28 }}>
          <Flex align="center" gap={10} style={{ flex: '1 1 200px', minWidth: 0 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: '#eff6ff',
                color: '#2563eb',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 17,
                flexShrink: 0,
              }}
            >
              <SafetyOutlined />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 15.5, fontWeight: 700, color: '#0f172a', lineHeight: 1.25 }}>
                {role ? `Chỉnh sửa vai trò: ${role.name}` : 'Tạo vai trò mới'}
              </div>
              <div className="responsive-hide-mobile" style={{ fontSize: 12.5, fontWeight: 400, color: '#64748b', marginTop: 2 }}>
                Điền thông tin cơ bản và thiết lập quyền hạn theo từng module hệ thống
              </div>
            </div>
          </Flex>
          <Button
            size="small"
            icon={hideInfo ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setHideInfo((v) => !v)}
          >
            {hideInfo ? 'Hiện thông tin' : 'Ẩn thông tin'}
          </Button>
        </Flex>
      }
      width={1140}
      centered
      footer={
        <Flex align="center" justify="space-between">
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {selectedSet.size === 0
              ? 'Chưa chọn quyền hạn nào'
              : `Đã chọn ${selectedSet.size} / ${allPerms.length} quyền hạn hệ thống`}
          </Typography.Text>
          <Flex gap={8}>
            <Button onClick={handleClose}>Huỷ</Button>
            <Button type="primary" loading={save.isPending} onClick={() => void onSubmit()}>
              {role ? 'Lưu thay đổi' : 'Tạo mới'}
            </Button>
          </Flex>
        </Flex>
      }
      styles={{ body: { padding: 0, maxHeight: 'calc(100vh / var(--app-zoom) - 180px)', overflow: 'hidden' } }}
      onCancel={handleClose}
      destroyOnHidden
    >
      <Form layout="vertical" onFinish={() => void onSubmit()}>
        <button type="submit" hidden />
        <div className={hideInfo ? 'responsive-split--role responsive-split--role-hidden' : 'responsive-split--role'}>
          {!hideInfo && (
            <RoleInfoSidebar
              control={control}
              role={role}
              selectedCount={selectedSet.size}
              totalPerms={allPerms.length}
              totalModules={allModules.length}
            />
          )}
          <RolePermissionMatrix
            allPerms={allPerms}
            allModules={allModules}
            selectedSet={selectedSet}
            onToggleCodes={toggleCodes}
          />
        </div>
      </Form>
    </Modal>
  )
}
