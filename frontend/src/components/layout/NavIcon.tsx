import type { ReactNode } from 'react'

export type NavIconName = 'home' | 'tasks' | 'calendar' | 'alert'

interface NavIconProps {
  name: NavIconName
  /** Bản đặc, dùng cho mục đang chọn. */
  solid?: boolean
}

/** Phần khung được tô đặc khi chọn; phần chi tiết đổi sang trắng để nổi trên khung. */
const SHAPES: Record<NavIconName, { body: ReactNode; detail: ReactNode }> = {
  home: {
    body: <path d="M4 10.9c0-.6.3-1.1.7-1.5l6-5.2a2 2 0 0 1 2.6 0l6 5.2c.4.4.7.9.7 1.5v7.6a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 18.5z" />,
    detail: <path d="M9.5 21v-4.5a2.5 2.5 0 0 1 5 0V21" />,
  },
  tasks: {
    body: <rect x="3.5" y="3.5" width="17" height="17" rx="5" />,
    detail: <path d="m8.2 12.3 2.6 2.6 5-5.4" />,
  },
  calendar: {
    body: <path d="M7.5 5h9a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4V9a4 4 0 0 1 4-4zM8 2.8V5M16 2.8V5" />,
    detail: <path d="M7.5 10.5h9M7.8 15.5h3" />,
  },
  alert: {
    body: <path d="M10.1 4.3a2.2 2.2 0 0 1 3.8 0l7 12.2a2.2 2.2 0 0 1-1.9 3.3H5a2.2 2.2 0 0 1-1.9-3.3z" />,
    detail: <path d="M12 9.3v3.9M12 16.3v.01" />,
  },
}

/** Bộ biểu tượng điều hướng /qc: nét đều, đầu tròn, có bản đặc cho mục đang chọn. */
export function NavIcon({ name, solid = false }: NavIconProps) {
  const { body, detail } = SHAPES[name]
  return (
    <svg
      className="nav-icon"
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g fill={solid ? 'currentColor' : 'none'}>{body}</g>
      <g stroke={solid ? '#ffffff' : 'currentColor'}>{detail}</g>
    </svg>
  )
}
