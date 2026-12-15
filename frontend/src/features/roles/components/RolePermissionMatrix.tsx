import { MoreOutlined, SearchOutlined } from '@ant-design/icons'
import { Button, Dropdown, Empty, Input, Select } from 'antd'
import { useMemo, useState } from 'react'
import { groupByModule, MODULE_LABEL, moduleLabel, type PermissionInfo } from '@/features/roles/roles.types'
import { getPermissionMethodMeta } from '@/features/roles/utils/permission-meta'
import { RolePermissionModuleCard } from './RolePermissionModuleCard'

interface RolePermissionMatrixProps {
  allPerms: readonly PermissionInfo[]
  allModules: readonly string[]
  selectedSet: Set<string>
  onToggleCodes: (codes: readonly string[], turnOn: boolean) => void
}

export function RolePermissionMatrix({
  allPerms,
  allModules,
  selectedSet,
  onToggleCodes,
}: RolePermissionMatrixProps) {
  const [permKeyword, setPermKeyword] = useState('')
  const [moduleFilter, setModuleFilter] = useState<string>('ALL')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'SELECTED' | 'UNSELECTED'>('ALL')
  const [actionFilter, setActionFilter] = useState<string>('ALL')
  const [collapsedModules, setCollapsedModules] = useState<Record<string, boolean>>({})

  const filteredPerms = useMemo(
    () =>
      allPerms.filter((p) => {
        if (moduleFilter !== 'ALL' && p.module !== moduleFilter) return false
        const isSelected = selectedSet.has(p.code)
        if (statusFilter === 'SELECTED' && !isSelected) return false
        if (statusFilter === 'UNSELECTED' && isSelected) return false
        const meta = getPermissionMethodMeta(p.code)
        if (actionFilter !== 'ALL' && meta.method !== actionFilter) return false
        if (permKeyword.trim()) {
          const q = permKeyword.trim().toLowerCase()
          if (
            !p.description.toLowerCase().includes(q) &&
            !p.code.toLowerCase().includes(q) &&
            !moduleLabel(p.module).toLowerCase().includes(q) &&
            !meta.path.toLowerCase().includes(q)
          ) {
            return false
          }
        }
        return true
      }),
    [allPerms, moduleFilter, statusFilter, actionFilter, permKeyword, selectedSet],
  )

  const groupedModules = useMemo(() => groupByModule(filteredPerms), [filteredPerms])

  const setAll = (turnOn: boolean) => onToggleCodes(filteredPerms.map((p) => p.code), turnOn)

  return (
    <div className="sheet-split__main">
      <div className="sheet-tools">
        <Input
          allowClear
          className="sheet-tools__search"
          prefix={<SearchOutlined />}
          placeholder="Tìm quyền"
          value={permKeyword}
          onChange={(e) => setPermKeyword(e.target.value)}
        />
        <Select
          value={moduleFilter}
          onChange={setModuleFilter}
          popupMatchSelectWidth={false}
          options={[
            { value: 'ALL', label: 'Mọi lĩnh vực' },
            ...allModules.map((m) => ({ value: m, label: MODULE_LABEL[m] ?? m })),
          ]}
        />
        <Select
          value={statusFilter}
          onChange={setStatusFilter}
          popupMatchSelectWidth={false}
          options={[
            { value: 'ALL', label: 'Mọi trạng thái' },
            { value: 'SELECTED', label: 'Đã bật' },
            { value: 'UNSELECTED', label: 'Chưa bật' },
          ]}
        />
        <Select
          value={actionFilter}
          onChange={setActionFilter}
          popupMatchSelectWidth={false}
          options={[
            { value: 'ALL', label: 'Mọi thao tác' },
            { value: 'GET', label: 'Xem' },
            { value: 'POST', label: 'Tạo' },
            { value: 'PUT', label: 'Cập nhật' },
            { value: 'DELETE', label: 'Xoá' },
          ]}
        />
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'on', label: 'Bật tất cả quyền đang hiện', onClick: () => setAll(true) },
              { key: 'off', label: 'Tắt tất cả quyền đang hiện', onClick: () => setAll(false) },
            ],
          }}
        >
          <Button aria-label="Thao tác khác" icon={<MoreOutlined />} />
        </Dropdown>
      </div>

      <div className="sheet-split__scroll">
        {groupedModules.length === 0 && <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có quyền nào khớp" />}
        {groupedModules.map(({ module, items }) => (
          <RolePermissionModuleCard
            key={module}
            module={module}
            items={items}
            selectedSet={selectedSet}
            isCollapsed={Boolean(collapsedModules[module])}
            onToggleCollapse={() => setCollapsedModules((prev) => ({ ...prev, [module]: !prev[module] }))}
            onToggleCodes={onToggleCodes}
          />
        ))}
      </div>
    </div>
  )
}
