import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { MenuEntry } from '@/components/layout/menu.types'

/** Số trang tối đa trên thanh: iPad dọc vừa 6, điện thoại vừa 4. */
export const DOCK_MAX = 6
export const DOCK_MAX_PHONE = 4

interface QuickDockState {
  enabled: boolean
  /** Trang người dùng tự chọn; null = dùng các trang đầu menu. */
  paths: readonly string[] | null
  setEnabled: (enabled: boolean) => void
  setPaths: (paths: readonly string[] | null) => void
}

/** Tuỳ chọn thanh chuyển trang nhanh, nhớ riêng trên từng máy. */
export const useQuickDockStore = create<QuickDockState>()(
  persist(
    (set) => ({
      enabled: true,
      paths: null,
      setEnabled: (enabled) => set({ enabled }),
      setPaths: (paths) => set({ paths }),
    }),
    { name: 'ksvh-quick-dock-v1' },
  ),
)

/** Các trang nằm trên thanh, theo đúng thứ tự người dùng chọn. Trang đã chọn mà nay không còn quyền thì bỏ qua. */
export function pickDockEntries(visible: readonly MenuEntry[], paths: readonly string[] | null, max: number = DOCK_MAX): MenuEntry[] {
  const picked = paths ? paths.flatMap((path) => visible.find((m) => m.path === path) ?? []) : visible
  return picked.slice(0, max)
}
