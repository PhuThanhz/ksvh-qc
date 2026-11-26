import { Button, Flex, Select, Table } from 'antd'
import { useCallback, useMemo, useState } from 'react'
import { TableCard } from '@/components/data-display/TableCard'
import { AdvancedFilter } from '@/components/data-entry/AdvancedFilter'
import { ErrorState } from '@/components/feedback/ErrorState'
import { useConfirm } from '@/components/feedback/useConfirm'
import { useNotify } from '@/components/feedback/useNotify'
import { PageContainer } from '@/components/layout/PageContainer'
import { PermissionDetailModal } from '@/features/roles/components/PermissionDetailModal'
import { PermissionFormModal } from '@/features/roles/components/PermissionFormModal'
import { usePermissionColumns, type ExtendedPermission } from '@/features/roles/components/permissionTableColumns'
import { usePermissionCatalog, useRoles } from '@/features/roles/hooks/useRoles'
import { MODULE_LABEL, deriveApiMeta, moduleLabel } from '@/features/roles/roles.types'
import { PERMISSIONS, ProtectedAction, usePermission } from '@/permissions'

/**
 * Danh mục permission (gán quyền cho vai trò làm ở form Vai trò).
 * Bảng danh sách tiêu chuẩn (Tên Permission, API Path, Method, Module, Xem chi tiết / Sửa / Xoá).
 */
export function PermissionListPage() {
  const { can } = usePermission()
  const canEdit = can(PERMISSIONS.ROLE.MANAGE)
  const confirm = useConfirm()
  const notify = useNotify()
  const catalog = usePermissionCatalog()
  const roles = useRoles()

  const [keyword, setKeyword] = useState('')
  const [moduleFilter, setModuleFilter] = useState<string | undefined>(undefined)
  const [methodFilter, setMethodFilter] = useState<string | undefined>(undefined)
  const [viewing, setViewing] = useState<ExtendedPermission | undefined>()
  const [formModal, setFormModal] = useState<{ open: boolean; permission?: ExtendedPermission }>({ open: false })
  const [customOverrides, setCustomOverrides] = useState<Record<string, ExtendedPermission>>({})
  const [deletedCodes, setDeletedCodes] = useState<Set<string>>(() => new Set())

  const roleList = useMemo(() => roles.data ?? [], [roles.data])

  const allPermissions = useMemo<ExtendedPermission[]>(() => {
    const base = (catalog.data ?? [])
      .filter((p) => !deletedCodes.has(p.code))
      .map((p) => {
        const override = customOverrides[p.code]
        const meta = deriveApiMeta(override ?? p)
        return {
          ...p,
          ...override,
          apiPath: meta.apiPath,
          method: meta.method,
        }
      })
    const added = Object.values(customOverrides).filter(
      (c) => !deletedCodes.has(c.code) && !(catalog.data ?? []).some((b) => b.code === c.code),
    )
    return [...added, ...base]
  }, [catalog.data, customOverrides, deletedCodes])

  const filteredList = useMemo(() => {
    let list = allPermissions
    if (moduleFilter) {
      list = list.filter((p) => p.module === moduleFilter)
    }
    if (methodFilter) {
      list = list.filter((p) => p.method === methodFilter)
    }
    if (keyword.trim()) {
      const q = keyword.trim().toLowerCase()
      list = list.filter(
        (p) =>
          p.code.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          (p.apiPath && p.apiPath.toLowerCase().includes(q)) ||
          p.module.toLowerCase().includes(q) ||
          moduleLabel(p.module).toLowerCase().includes(q),
      )
    }
    return list
  }, [allPermissions, moduleFilter, methodFilter, keyword])

  const moduleOptions = useMemo(() => {
    const mods = Array.from(new Set(allPermissions.map((p) => p.module)))
    return mods.map((m) => ({ value: m, label: `${m.toUpperCase()} (${MODULE_LABEL[m] ?? m})` }))
  }, [allPermissions])

  const handleSavePermission = useCallback((saved: ExtendedPermission) => {
    setCustomOverrides((prev) => ({ ...prev, [saved.code]: saved }))
  }, [])

  const handleDeletePermission = useCallback(
    async (p: ExtendedPermission) => {
      const ok = await confirm({
        title: `Xoá quyền "${p.description}"?`,
        content: `Bạn có chắc chắn muốn xoá quyền "${p.description}" (${p.apiPath})?`,
        okText: 'Xoá',
        danger: true,
      })
      if (!ok) return
      setDeletedCodes((prev) => new Set([...prev, p.code]))
      notify.success(`Đã xoá quyền "${p.description}"`)
    },
    [confirm, notify],
  )

  const handleView = useCallback((p: ExtendedPermission) => setViewing(p), [])
  const handleEdit = useCallback((p: ExtendedPermission) => setFormModal({ open: true, permission: p }), [])

  const listColumns = usePermissionColumns({
    onView: handleView,
    onEdit: handleEdit,
    onDelete: handleDeletePermission,
  })

  const error = (catalog.error && !catalog.data) || (roles.error && !roles.data)
  const activeFilterCount = (moduleFilter ? 1 : 0) + (methodFilter ? 1 : 0) + (keyword.trim() ? 1 : 0)

  return (
    <PageContainer
      title="Quản lý quyền hạn"
      subtitle="Quản lý danh mục quyền hạn (Permission), đường dẫn API Path và phương thức HTTP; gán quyền cho vai trò ở trang Vai trò"
      extra={
        <ProtectedAction access={PERMISSIONS.ROLE.MANAGE}>
          <Button type="primary" onClick={() => setFormModal({ open: true })}>
            Thêm quyền
          </Button>
        </ProtectedAction>
      }
    >
      <Flex vertical gap={16}>
        <AdvancedFilter
          search={{
            value: keyword,
            placeholder: 'Tìm theo tên quyền, API path, mã code hoặc module...',
            onSearch: setKeyword,
          }}
          activeCount={activeFilterCount}
          onReset={() => {
            setKeyword('')
            setModuleFilter(undefined)
            setMethodFilter(undefined)
          }}
        >
          <Select
            allowClear
            placeholder="Thuộc Module"
            style={{ width: 230 }}
            value={moduleFilter}
            onChange={setModuleFilter}
            options={moduleOptions}
          />
          <Select
            allowClear
            placeholder="Method"
            style={{ width: 150 }}
            value={methodFilter}
            onChange={setMethodFilter}
            options={[
              { value: 'GET', label: 'GET' },
              { value: 'POST', label: 'POST' },
              { value: 'PUT', label: 'PUT' },
              { value: 'PATCH', label: 'PATCH' },
              { value: 'DELETE', label: 'DELETE' },
            ]}
          />
          <span className="app-stat-chip">
            Hiển thị <strong>{filteredList.length}</strong> / {allPermissions.length} quyền
          </span>
        </AdvancedFilter>

        {error ? (
          <ErrorState
            onRetry={() => {
              void catalog.refetch()
              void roles.refetch()
            }}
          />
        ) : (
          <TableCard>
            <Table<ExtendedPermission>
              rowKey="code"
              size="middle"
              loading={catalog.isFetching || roles.isFetching}
              dataSource={filteredList}
              columns={listColumns}
              pagination={false}
              scroll={{ x: 1050 }}
            />
          </TableCard>
        )}
      </Flex>

      <PermissionDetailModal
        open={Boolean(viewing)}
        permission={viewing}
        roles={roleList}
        canEdit={canEdit}
        onClose={() => setViewing(undefined)}
        onEdit={(p) => setFormModal({ open: true, permission: p })}
      />

      <PermissionFormModal
        open={formModal.open}
        permission={formModal.permission}
        onClose={() => setFormModal({ open: false })}
        onSave={handleSavePermission}
      />
    </PageContainer>
  )
}
