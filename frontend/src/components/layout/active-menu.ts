import type { MenuEntry } from '@/components/layout/menu.types'

/**
 * Mục menu ứng với trang đang mở: path dài nhất khớp URL.
 * Mục cha của mục khác (Tổng quan = /admin) chỉ khớp khi đúng trang đó, không sáng nhầm ở trang ngoài menu.
 */
export function findActiveEntry(visible: readonly MenuEntry[], pathname: string): MenuEntry | undefined {
  return visible
    .filter((m) => pathname === m.path || (pathname.startsWith(`${m.path}/`) && !visible.some((o) => o.path.startsWith(`${m.path}/`))))
    .sort((a, b) => b.path.length - a.path.length)[0]
}
