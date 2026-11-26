import { RightOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'

interface Props {
  name: string
  ratedCount: number
  totalCount: number
  failCount: number
  collapsed: boolean
  onToggle: () => void
  children: ReactNode
}

/** Một nhóm tiêu chí thu/gọn được, tiêu đề hiện x/y đã chấm và số lỗi. */
export function ExecutionCriteriaGroup({ name, ratedCount, totalCount, failCount, collapsed, onToggle, children }: Props) {
  const done = ratedCount === totalCount
  return (
    <section>
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={onToggle}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 4px',
          border: 'none',
          background: 'transparent',
          fontFamily: 'inherit',
          textAlign: 'left',
          cursor: 'pointer',
        }}
      >
        <RightOutlined
          style={{
            fontSize: 11,
            color: 'var(--app-text-secondary)',
            transform: collapsed ? 'none' : 'rotate(90deg)',
            transition: 'transform 0.2s',
          }}
        />
        <span style={{ flex: 1, minWidth: 0, fontSize: 13, fontWeight: 700, color: 'var(--app-text)', textTransform: 'uppercase', letterSpacing: 0.3 }}>
          {name}
        </span>
        {failCount > 0 && (
          <span style={pillStyle('var(--app-danger)', 'var(--app-danger-bg)')}>{failCount} lỗi</span>
        )}
        <span style={done ? pillStyle('var(--app-success)', 'var(--app-success-bg)') : pillStyle('var(--app-info)', 'var(--app-info-bg)')}>
          {ratedCount}/{totalCount}
        </span>
      </button>
      {/* Lưới tự co giãn: 1 cột trên điện thoại, 2–3 cột trên iPad/PC khi khung đủ rộng. */}
      {!collapsed && (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))',
            alignItems: 'start',
            gap: 10,
          }}
        >
          {children}
        </div>
      )}
    </section>
  )
}

function pillStyle(color: string, background: string) {
  return {
    flex: 'none',
    padding: '2px 10px',
    borderRadius: 'var(--radius-full)',
    fontSize: 12,
    fontWeight: 700,
    color,
    background,
  } as const
}
