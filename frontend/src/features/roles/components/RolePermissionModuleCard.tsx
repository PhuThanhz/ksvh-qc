import { AppstoreOutlined } from '@ant-design/icons'
import { Flex, Switch, Tag, Typography } from 'antd'
import { memo } from 'react'
import { moduleLabel, type PermissionInfo } from '@/features/roles/roles.types'

export interface RolePermissionModuleCardProps {
  module: string
  items: PermissionInfo[]
  selectedSet: Set<string>
  isCollapsed: boolean
  onToggleCollapse: (module: string) => void
  onToggleCodes: (codes: string[], turnOn: boolean) => void
}

function getPermissionMethodMeta(code: string): { method: string; color: string; path: string } {
  const [mod, action] = code.split(':')
  const basePath = `/api/v1/${mod}s`
  if (action?.includes('read')) {
    return { method: 'GET', color: '#16a34a', path: basePath }
  }
  if (action?.includes('create') || action?.includes('upload') || action?.includes('perform')) {
    return { method: 'POST', color: '#2563eb', path: basePath }
  }
  if (action?.includes('delete') || action?.includes('cancel')) {
    return { method: 'DELETE', color: '#dc2626', path: `${basePath}/{id}` }
  }
  return { method: 'PUT', color: '#d97706', path: `${basePath}/{id}` }
}

export const RolePermissionModuleCard = memo(function RolePermissionModuleCard({
  module,
  items,
  selectedSet,
  isCollapsed,
  onToggleCollapse,
  onToggleCodes,
}: RolePermissionModuleCardProps) {
  const codes = items.map((p) => p.code)
  const allChecked = codes.length > 0 && codes.every((c) => selectedSet.has(c))

  return (
    <div
      style={{
        borderRadius: 12,
        border: '1px solid #e2e8f0',
        borderLeft: '3px solid #2563eb',
        background: '#ffffff',
        overflow: 'hidden',
      }}
    >
      <Flex
        align="center"
        justify="space-between"
        style={{
          padding: '10px 16px',
          background: '#f8fafc',
          borderBottom: isCollapsed ? 'none' : '1px solid #eef2f6',
        }}
      >
        <Flex
          align="center"
          gap={10}
          style={{ cursor: 'pointer', userSelect: 'none' }}
          onClick={() => onToggleCollapse(module)}
        >
          <div
            style={{
              width: 28,
              height: 28,
              borderRadius: 7,
              background: '#eff6ff',
              color: '#2563eb',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13,
            }}
          >
            <AppstoreOutlined />
          </div>
          <Typography.Text strong style={{ fontSize: 14, color: '#0f172a' }}>
            {moduleLabel(module)}
          </Typography.Text>
          <span className="code-tag--blue">{module.toUpperCase()}</span>
          <Tag color="blue" style={{ margin: 0, borderRadius: 999 }}>
            {items.length} quyền
          </Tag>
        </Flex>

        <Flex align="center" gap={8}>
          <span style={{ fontSize: 12.5, color: '#64748b' }}>Bật tất cả trong nhóm</span>
          <Switch
            size="small"
            checked={allChecked}
            onChange={(checked) => onToggleCodes(codes, checked)}
          />
        </Flex>
      </Flex>

      {!isCollapsed && (
        <div
          style={{
            padding: 14,
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(290px, 1fr))',
            gap: 10,
          }}
        >
          {items.map((p: PermissionInfo) => {
            const checked = selectedSet.has(p.code)
            const meta = getPermissionMethodMeta(p.code)
            return (
              <div
                key={p.code}
                onClick={() => onToggleCodes([p.code], !checked)}
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  border: `1px solid ${checked ? '#93c5fd' : '#e2e8f0'}`,
                  background: checked ? '#eff6ff' : '#ffffff',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: 12,
                  transition: 'background-color 0.15s ease, border-color 0.15s ease',
                }}
              >
                <Switch
                  size="small"
                  checked={checked}
                  onClick={(_, e) => e.stopPropagation()}
                  onChange={(val) => onToggleCodes([p.code], val)}
                  style={{ marginTop: 3 }}
                />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: '#0f172a',
                      lineHeight: 1.35,
                    }}
                  >
                    {p.description}
                  </div>
                  <Flex align="center" gap={6} wrap style={{ marginTop: 4 }}>
                    <span
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 4,
                        fontSize: 11,
                        fontWeight: 700,
                        color: meta.color,
                      }}
                    >
                      <span
                        style={{
                          width: 5,
                          height: 5,
                          borderRadius: '50%',
                          background: meta.color,
                        }}
                      />
                      {meta.method}
                    </span>
                    <span
                      style={{
                        fontSize: 11.5,
                        fontFamily: 'var(--font-family-code)',
                        color: '#64748b',
                      }}
                    >
                      {meta.path} · {p.code}
                    </span>
                  </Flex>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
})
