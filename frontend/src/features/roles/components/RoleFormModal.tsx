import {
  DownOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  SafetyOutlined,
  SearchOutlined,
} from '@ant-design/icons'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button, Dropdown, Flex, Form, Input, Modal, Select, Typography } from 'antd'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { useNotify } from '@/components/feedback/useNotify'
import { RoleBasicInfoPane } from '@/features/roles/components/RoleBasicInfoPane'
import { RolePermissionModuleCard } from '@/features/roles/components/RolePermissionModuleCard'
import { usePermissionCatalog, useRoles, useSaveRole } from '@/features/roles/hooks/useRoles'
import { groupByModule, MODULE_LABEL, type Role } from '@/features/roles/roles.types'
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
  const [permKeyword, setPermKeyword] = useState('')
  const [moduleFilter, setModuleFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SELECTED' | 'UNSELECTED'>('ALL')
  const [actionFilter, setActionFilter] = useState<string>('ALL')
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({})

  const { control, handleSubmit, reset, setError, setValue, getValues, formState } = useForm<RoleFormValues>({
    resolver: zodResolver(roleSchema),
    defaultValues: EMPTY,
  })

  const selectedList = useWatch({ control, name: 'permissions' })
  const selectedSet = useMemo(() => new Set(selectedList ?? []), [selectedList])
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

  const nameValue = useWatch({ control, name: 'name' })
  useEffect(() => {
    if (!role && nameValue) {
      setValue('code', toUpperSnakeCode(nameValue, 'ROLE'), { shouldValidate: true })
    }
  }, [role, nameValue, setValue])

  const allPerms = useMemo(() => catalog.data ?? [], [catalog.data])
  const allModules = useMemo(() => Array.from(new Set(allPerms.map((p) => p.module))), [allPerms])

  const filteredPerms = useMemo(() => {
    let list = allPerms
    if (moduleFilter !== 'ALL') list = list.filter((p) => p.module === moduleFilter)
    if (statusFilter === 'SELECTED') list = list.filter((p) => selectedSet.has(p.code))
    else if (statusFilter === 'UNSELECTED') list = list.filter((p) => !selectedSet.has(p.code))
    if (actionFilter !== 'ALL') {
      list = list.filter((p) => {
        const action = p.code.split(':')[1] ?? ''
        if (actionFilter === 'GET') return action.includes('read')
        if (actionFilter === 'POST') return action.includes('create') || action.includes('upload') || action.includes('perform')
        if (actionFilter === 'DELETE') return action.includes('delete') || action.includes('cancel')
        return !action.includes('read') && !action.includes('create') && !action.includes('upload') && !action.includes('perform') && !action.includes('delete') && !action.includes('cancel')
      })
    }
    if (permKeyword.trim()) {
      const q = permKeyword.trim().toLowerCase()
      list = list.filter((p) => p.code.toLowerCase().includes(q) || p.description.toLowerCase().includes(q) || p.module.toLowerCase().includes(q))
    }
    return list
  }, [allPerms, moduleFilter, statusFilter, actionFilter, permKeyword, selectedSet])

  const groupedModules = useMemo(() => groupByModule(filteredPerms), [filteredPerms])

  const toggleCodes = useCallback((codes: string[], turnOn: boolean) => {
    const current = getValues('permissions') ?? []
    const set = new Set(current)
    codes.forEach((c) => (turnOn ? set.add(c) : set.delete(c)))
    setValue('permissions', [...set], { shouldDirty: true, shouldValidate: true })
  }, [getValues, setValue])

  const toggleCollapse = useCallback((mod: string) => {
    setCollapsedModules((prev) => ({ ...prev, [mod]: !prev[mod] }))
  }, [])

  const onSubmit = handleSubmit((values) => {
    save.mutate(
      { id: role?.id, body: values },
      {
        onSuccess: () => {
          notify.success(role ? 'Đã cập nhật vai trò' : 'Đã tạo mới vai trò')
          onClose()
        },
        onError: (err) => {
          if (!applyFieldErrors(err, setError)) notify.error(getErrorMessage(err))
        },
      },
    )
  })

  return (
    <Modal
      open={open}
      title={
        <Flex align="center" justify="space-between" style={{ paddingRight: 32 }}>
          <Flex align="center" gap={10}>
            <div style={{ width: 32, height: 32, borderRadius: 8, background: '#eff6ff', color: '#2563eb', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
              <SafetyOutlined />
            </div>
            <div>
              <Typography.Title level={5} style={{ margin: 0 }}>
                {role ? `Chỉnh sửa vai trò: ${role.name}` : 'Thêm mới vai trò người dùng'}
              </Typography.Title>
              <div style={{ fontSize: 12.5, color: '#64748b' }}>Thiết lập thông tin và ma trận quyền hạn</div>
            </div>
          </Flex>
          <Button size="small" type="text" onClick={() => setHideInfo(!hideInfo)} icon={hideInfo ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}>
            {hideInfo ? 'Hiện thông tin' : 'Mở rộng ma trận'}
          </Button>
        </Flex>
      }
      width={hideInfo ? 980 : 1240}
      style={{ top: 20 }}
      styles={{ body: { padding: 0 } }}
      onCancel={onClose}
      destroyOnHidden
      footer={
        <Flex align="center" justify="space-between" style={{ padding: '12px 20px', borderTop: '1px solid #eef2f6' }}>
          <span style={{ fontSize: 12.5, color: '#64748b' }}>Đã bật {selectedSet.size} / {allPerms.length} quyền</span>
          <Flex gap={8}>
            <Button onClick={onClose}>Huỷ bỏ</Button>
            <Button type="primary" loading={save.isPending || formState.isSubmitting} onClick={() => void onSubmit()}>
              {role ? 'Lưu thay đổi' : 'Tạo vai trò'}
            </Button>
          </Flex>
        </Flex>
      }
    >
      <Form layout="vertical" onFinish={() => void onSubmit()}>
        <button type="submit" hidden />
        <div style={{ display: 'grid', gridTemplateColumns: hideInfo ? '1fr' : '310px 1fr', height: 'calc(100vh / var(--app-zoom) - 220px)', minHeight: 520, maxHeight: 680 }}>
          {!hideInfo && (
            <RoleBasicInfoPane control={control} role={role} selectedCount={selectedSet.size} totalPermCount={allPerms.length} moduleCount={allModules.length} />
          )}

          <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden', background: '#ffffff' }}>
            <div style={{ padding: '16px 20px 12px', borderBottom: '1px solid #eef2f6' }}>
              <Flex align="center" gap={8} style={{ marginBottom: 12 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#2563eb' }} />
                <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.06em', color: '#1e293b' }}>PHÂN QUYỀN</span>
                <span style={{ fontSize: 12.5, color: '#64748b' }}>Bật / tắt từng quyền hoặc toàn bộ module</span>
              </Flex>

              <Flex gap={8} wrap="wrap" align="center">
                <Input
                  allowClear
                  prefix={<SearchOutlined style={{ color: '#64748b' }} />}
                  placeholder="Tìm theo tên quyền, mã code, API path, module..."
                  value={permKeyword}
                  onChange={(e) => setPermKeyword(e.target.value)}
                  style={{ flex: 1, minWidth: 220 }}
                />
                <Select
                  value={moduleFilter}
                  onChange={setModuleFilter}
                  style={{ width: 170 }}
                  options={[{ value: 'ALL', label: 'Tất cả lĩnh vực' }, ...allModules.map((m) => ({ value: m, label: MODULE_LABEL[m] ?? m }))]}
                />
                <Select
                  value={statusFilter}
                  onChange={setStatusFilter}
                  style={{ width: 145 }}
                  options={[{ value: 'ALL', label: 'Tất cả trạng thái' }, { value: 'SELECTED', label: 'Đã bật' }, { value: 'UNSELECTED', label: 'Chưa bật' }]}
                />
                <Select
                  value={actionFilter}
                  onChange={setActionFilter}
                  style={{ width: 140 }}
                  options={[
                    { value: 'ALL', label: 'Tất cả thao tác' },
                    { value: 'GET', label: 'GET (Xem)' },
                    { value: 'POST', label: 'POST (Tạo)' },
                    { value: 'PUT', label: 'PUT (Cập nhật)' },
                    { value: 'DELETE', label: 'DELETE (Xoá)' },
                  ]}
                />
                <Dropdown
                  trigger={['click']}
                  menu={{
                    items: [
                      { key: 'select-all', label: 'Bật tất cả quyền đang hiển thị', onClick: () => toggleCodes(filteredPerms.map((p) => p.code), true) },
                      { key: 'clear-all', label: 'Tắt tất cả quyền đang hiển thị', onClick: () => toggleCodes(filteredPerms.map((p) => p.code), false) },
                    ],
                  }}
                >
                  <Button>Thao tác <DownOutlined style={{ fontSize: 11 }} /></Button>
                </Dropdown>
              </Flex>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '16px 20px' }}>
              <Flex vertical gap={16}>
                {groupedModules.map(({ module, items }) => (
                  <RolePermissionModuleCard
                    key={module}
                    module={module}
                    items={items}
                    selectedSet={selectedSet}
                    isCollapsed={Boolean(collapsedModules[module])}
                    onToggleCollapse={toggleCollapse}
                    onToggleCodes={toggleCodes}
                  />
                ))}
              </Flex>
            </div>
          </div>
        </div>
      </Form>
    </Modal>
  )
}
