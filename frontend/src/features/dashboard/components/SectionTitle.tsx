import { Typography } from 'antd'

/** Tiêu đề nằm trực tiếp trên nền ảnh tối → chữ trắng có bóng để dễ đọc. */
export function SectionTitle({ children, note }: { children: string; note?: string }) {
  return (
    <Typography.Title
      level={3}
      style={{ margin: '12px 0 0', fontSize: 20, fontWeight: 700, letterSpacing: '-0.02em', color: '#ffffff', textShadow: '0 1px 2px rgba(0, 0, 0, 0.18)' }}
    >
      {children}
      {note && <span style={{ marginLeft: 10, fontSize: 14, fontWeight: 500, letterSpacing: 0, color: 'rgba(255, 255, 255, 0.82)' }}>{note}</span>}
    </Typography.Title>
  )
}
