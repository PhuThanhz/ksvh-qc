import { RightOutlined } from '@ant-design/icons'
import { Button, Switch, Tooltip } from 'antd'
import { moduleLabel, type PermissionInfo } from '@/features/roles/roles.types'
import { getPermissionMethodMeta } from '@/features/roles/utils/permission-meta'

interface RolePermissionModuleCardProps {
  module: string
  items: readonly PermissionInfo[]
  selectedSet: Set<string>
  isCollapsed: boolean
  onToggleCollapse: () => void
  onToggleCodes: (codes: readonly string[], turnOn: boolean) => void
}

export function RolePermissionModuleCard({
  module,
  items,
  selectedSet,
  isCollapsed,
  onToggleCollapse,
  onToggleCodes,
}: RolePermissionModuleCardProps) {
  const codes = items.map((p) => p.code)
  const allChecked = codes.length > 0 && codes.every((c) => selectedSet.has(c))

  const onCount = codes.filter((c) => selectedSet.has(c)).length

  return (
    <section className="form-section">
      <header className="form-section__head">
        <button type="button" className="sheet-collapse" aria-expanded={!isCollapsed} onClick={onToggleCollapse}>
          <RightOutlined rotate={isCollapsed ? 0 : 90} />
          {moduleLabel(module)}
          <span>{onCount}/{items.length}</span>
        </button>
        <Button type="link" size="small" onClick={() => onToggleCodes(codes, !allChecked)}>
          {allChecked ? 'Tắt hết' : 'Bật hết'}
        </Button>
      </header>
      {!isCollapsed && (
        <div className="form-section__card sheet-rows-2">
          {items.map((p) => {
            const meta = getPermissionMethodMeta(p.code)
            return (
              <Tooltip key={p.code} title={`${meta.method} ${meta.path} · ${p.code}`} mouseEnterDelay={0.5}>
                <label className="sheet-row">
                  <span className="sheet-row__text">{p.description}</span>
                  <Switch size="small" checked={selectedSet.has(p.code)} onChange={(val) => onToggleCodes([p.code], val)} />
                </label>
              </Tooltip>
            )
          })}
        </div>
      )}
    </section>
  )
}
