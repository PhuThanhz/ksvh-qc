import { DownOutlined, SearchOutlined } from '@ant-design/icons'
import { Button, Dropdown, Flex, Input, Select } from 'antd'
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

  return (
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
            options={[
              { value: 'ALL', label: 'Tất cả lĩnh vực' },
              ...allModules.map((m) => ({ value: m, label: MODULE_LABEL[m] ?? m })),
            ]}
          />
          <Select
            value={statusFilter}
            onChange={setStatusFilter}
            style={{ width: 145 }}
            options={[
              { value: 'ALL', label: 'Tất cả trạng thái' },
              { value: 'SELECTED', label: 'Đã bật' },
              { value: 'UNSELECTED', label: 'Chưa bật' },
            ]}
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
                {
                  key: 'select-all',
                  label: 'Bật tất cả quyền đang hiển thị',
                  onClick: () => onToggleCodes(filteredPerms.map((p) => p.code), true),
                },
                {
                  key: 'clear-all',
                  label: 'Tắt tất cả quyền đang hiển thị',
                  onClick: () => onToggleCodes(filteredPerms.map((p) => p.code), false),
                },
              ],
            }}
          >
            <Button>
              Thao tác <DownOutlined style={{ fontSize: 11 }} />
            </Button>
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
              onToggleCollapse={() =>
                setCollapsedModules((prev) => ({ ...prev, [module]: !prev[module] }))
              }
              onToggleCodes={onToggleCodes}
            />
          ))}
        </Flex>
      </div>
    </div>
  )
}
