import { ProgressBar } from 'antd-mobile'
import type { CSSProperties } from 'react'

interface Props {
  ratedCount: number
  totalCriteria: number
  passCount: number
  failCount: number
  naCount: number
}

/** Thanh tiến độ dính đầu màn chấm (kính mờ). */
export function ExecutionStickyProgress({ ratedCount, totalCriteria, passCount, failCount, naCount }: Props) {
  if (totalCriteria === 0) return null
  const percent = Math.round((ratedCount / totalCriteria) * 100)
  const done = ratedCount === totalCriteria

  return (
    <div
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        padding: '8px 16px 10px',
        background: 'var(--app-glass-bg, rgba(255, 255, 255, 0.85))',
        backdropFilter: 'blur(14px) saturate(160%)',
        WebkitBackdropFilter: 'blur(14px) saturate(160%)',
        borderBottom: '1px solid var(--app-border)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
        <span style={{ fontSize: 13, color: 'var(--app-text-body)' }}>
          Đã chấm{' '}
          <b style={{ color: 'var(--app-text)' }}>
            {ratedCount}/{totalCriteria}
          </b>{' '}
          · {percent}%
        </span>
        <span style={{ display: 'flex', gap: 4 }}>
          <span style={countPill('var(--app-success)', 'var(--app-success-bg)')}>{passCount} Đạt</span>
          <span style={countPill('var(--app-danger)', 'var(--app-danger-bg)')}>{failCount} Lỗi</span>
          <span style={countPill('var(--app-text-secondary)', 'var(--app-surface-sunken)')}>{naCount} N/A</span>
        </span>
      </div>
      <ProgressBar
        percent={percent}
        style={
          {
            '--track-width': '6px',
            '--track-color': 'var(--app-surface-sunken)',
            '--fill-color': done ? 'var(--app-success)' : 'var(--app-info)',
          } as CSSProperties
        }
      />
    </div>
  )
}

function countPill(color: string, background: string): CSSProperties {
  return { padding: '1px 8px', borderRadius: 'var(--radius-full)', fontSize: 11, fontWeight: 700, color, background }
}
