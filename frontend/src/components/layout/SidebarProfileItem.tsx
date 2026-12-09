import type { ReactNode } from 'react'

export interface SidebarProfileItemProps {
  tone: string
  icon: ReactNode
  title: string
  desc: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}

/** Một mục trong menu tài khoản ở chân sidebar. */
export function SidebarProfileItem({ tone, icon, title, desc, onClick, danger, disabled }: SidebarProfileItemProps) {
  return (
    <button
      type="button"
      className={`sidebar-profile-flyout__item${danger ? ' sidebar-profile-flyout__item--danger' : ''}`}
      disabled={disabled}
      onClick={onClick}
    >
      <span className={`sidebar-profile-flyout__icon sidebar-profile-flyout__icon--${tone}`}>{icon}</span>
      <div className="sidebar-profile-flyout__text">
        <span className="sidebar-profile-flyout__title">{title}</span>
        <span className="sidebar-profile-flyout__desc">{desc}</span>
      </div>
    </button>
  )
}
