import { CheckCircleFilled, CloseOutlined } from '@ant-design/icons'
import { Button, Switch } from 'antd'
import { useState } from 'react'
import { SheetModal } from '@/components/feedback/SheetModal'
import type { MenuEntry } from '@/components/layout/menu.types'
import { DOCK_MAX, DOCK_MAX_PHONE, pickDockEntries, useQuickDockStore } from '@/components/layout/quick-dock.store'
import { useIsMobile } from '@/hooks/useIsMobile'
import { usePermission } from '@/permissions'

/** Tuỳ chỉnh thanh chuyển trang nhanh: xem trước ngay trên hình nền, chạm ô bên dưới để thêm hoặc bỏ. Có hiệu lực ngay. */
export function QuickDockSettings({ menu, onClose }: { menu: readonly MenuEntry[]; onClose: () => void }) {
  const { allows } = usePermission()
  const max = useIsMobile() ? DOCK_MAX_PHONE : DOCK_MAX
  const { enabled, paths, setEnabled, setPaths } = useQuickDockStore()
  /** Số lần chạm thêm khi thanh đã đầy: đổi key để thanh rung nhẹ mỗi lần. */
  const [refused, setRefused] = useState(0)

  const visible = menu.filter((m) => allows(m.access))
  const picked = pickDockEntries(visible, paths, max)
  const pickedPaths = picked.map((m) => m.path)
  // Trang không thuộc nhóm nào (Tổng quan) xếp chung với nhóm đầu tiên
  const firstGroup = visible.find((m) => m.group)?.group
  const groups = [...new Set(visible.map((m) => m.group ?? firstGroup))]

  const toggle = (path: string) => {
    const on = pickedPaths.includes(path)
    // Thanh luôn còn ít nhất một trang; muốn ẩn hẳn thì dùng công tắc
    if (on && picked.length === 1) return
    if (!on && picked.length >= max) {
      setRefused((n) => n + 1)
      return
    }
    setRefused(0)
    setPaths(on ? pickedPaths.filter((p) => p !== path) : [...pickedPaths, path])
  }

  return (
    <SheetModal
      open
      title="Tuỳ chỉnh thanh chuyển trang"
      width={600}
      mask={{ closable: true }}
      onCancel={onClose}
      footer={[
        <Button key="reset" disabled={!paths} onClick={() => setPaths(null)}>Về mặc định</Button>,
        <Button key="done" type="primary" onClick={onClose}>Xong</Button>,
      ]}
    >
      <div className={`dock-preview${enabled ? '' : ' dock-preview--off'}`}>
        <div className="dock-preview__note" aria-live="polite">
          {refused > 0 ? `Thanh đã đủ ${max} trang, chạm bỏ bớt một trang trước` : `${picked.length}/${max} trang`}
        </div>
        <div key={refused} className={`dock-preview__bar${refused > 0 ? ' dock-preview__bar--full' : ''}`}>
          {picked.map((m) => (
            <button
              key={m.path}
              type="button"
              className="dock-preview__slot"
              aria-label={`Bỏ ${m.label} khỏi thanh`}
              disabled={picked.length === 1}
              onClick={() => toggle(m.path)}
            >
              {m.icon}
              <span>{m.short ?? m.label}</span>
              <span className="dock-preview__remove" aria-hidden="true"><CloseOutlined /></span>
            </button>
          ))}
          {Array.from({ length: max - picked.length }, (_, i) => <span key={i} className="dock-preview__empty" aria-hidden="true" />)}
        </div>
      </div>

      {groups.map((group) => (
        <section key={group ?? 'all'} className="dock-group">
          {group && <h3 className="dock-group__title">{group}</h3>}
          <div className="dock-group__grid">
            {visible.filter((m) => (m.group ?? firstGroup) === group).map((m) => {
              const on = pickedPaths.includes(m.path)
              return (
                <button
                  key={m.path}
                  type="button"
                  aria-pressed={on}
                  aria-label={m.label}
                  className={`dock-tile${on ? ' dock-tile--on' : ''}`}
                  onClick={() => toggle(m.path)}
                >
                  {m.icon}
                  <span>{m.short ?? m.label}</span>
                  {on && <CheckCircleFilled className="dock-tile__check" />}
                </button>
              )
            })}
          </div>
        </section>
      ))}

      <label className="dock-switch">
        <span>Hiện thanh ở đáy màn hình</span>
        <Switch checked={enabled} onChange={setEnabled} />
      </label>
    </SheetModal>
  )
}
