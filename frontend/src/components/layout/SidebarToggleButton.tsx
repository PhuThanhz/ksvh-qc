export interface SidebarToggleButtonProps {
  collapsed?: boolean
  onClick: () => void
}

/** Nút thu gọn / mở thanh điều hướng: biểu tượng 3 gạch (hamburger). */
export function SidebarToggleButton({ collapsed, onClick }: SidebarToggleButtonProps) {
  const label = collapsed ? 'Mở thanh điều hướng' : 'Thu gọn thanh điều hướng'
  return (
    <button
      type="button"
      className="sidebar-toggle"
      onClick={onClick}
      aria-label={label}
      aria-expanded={!collapsed}
      title={label}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  )
}
