import type { ReactNode } from 'react'

export interface SidebarProfileItemProps {
  /** Màu ô biểu tượng, cùng bảng màu với bảng Tài khoản bên /qc. */
  tone: 'blue' | 'purple' | 'gray' | 'indigo' | 'red'
  icon: ReactNode
  title: string
  onClick: () => void
  disabled?: boolean
}

/** Một mục trong menu tài khoản ở chân sidebar: ô biểu tượng màu + một dòng chữ. */
export function SidebarProfileItem({ tone, icon, title, onClick, disabled }: SidebarProfileItemProps) {
  return (
    <button type="button" className="sidebar-profile-flyout__item" disabled={disabled} onClick={onClick}>
      <span className={`sidebar-profile-flyout__icon sidebar-profile-flyout__icon--${tone}`} aria-hidden="true">{icon}</span>
      <span className="sidebar-profile-flyout__title">{title}</span>
    </button>
  )
}
