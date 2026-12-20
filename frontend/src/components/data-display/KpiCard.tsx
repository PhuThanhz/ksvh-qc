import { RightOutlined } from '@ant-design/icons'
import { Card, Flex, Skeleton } from 'antd'
import type { ReactNode } from 'react'

export type KpiTone = 'neutral' | 'blue' | 'critical' | 'good' | 'warning'

const TONES: Record<KpiTone, string> = {
  neutral: 'var(--app-text-secondary)',
  blue: 'var(--app-text-secondary)',
  critical: 'var(--app-danger)',
  good: 'var(--app-success)',
  warning: 'var(--app-warning)',
}

export interface KpiCardProps {
  label: string
  value: ReactNode
  unit?: string
  icon: ReactNode
  tone?: KpiTone
  /** Dòng phụ dưới số (so sánh, ghi chú). */
  footnote?: ReactNode
  loading?: boolean
  onClick?: () => void
}

/** Ô chỉ số: nhãn kèm icon nhỏ theo tông màu, số lớn đậm, dòng phụ. Bấm được (có mũi tên) nếu có onClick. */
export function KpiCard({ label, value, unit, icon, tone = 'neutral', footnote, loading, onClick }: KpiCardProps) {
  return (
    <Card
      className="kpi-card"
      hoverable={!!onClick}
      onClick={onClick}
      style={{ height: '100%', cursor: onClick ? 'pointer' : 'default' }}
    >
      <Flex align="center" gap={8} className="kpi-card__label" style={{ fontWeight: 500, color: 'var(--app-text-body)' }}>
        <span style={{ color: TONES[tone], fontSize: 15, lineHeight: 1 }}>{icon}</span>
        <span style={{ flex: 1, minWidth: 0 }}>{label}</span>
        {onClick && <RightOutlined style={{ fontSize: 12, color: 'var(--app-text-secondary)' }} />}
      </Flex>
      {loading ? (
        <Skeleton.Input active style={{ marginTop: 8, width: 96 }} />
      ) : (
        <Flex align="baseline" gap={6} style={{ marginTop: 6 }}>
          <span
            className="kpi-card__value"
            style={{ fontWeight: 750, letterSpacing: '-0.02em', color: '#1d1d1f', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}
          >
            {value}
          </span>
          {unit && <span style={{ fontSize: 15, color: 'var(--app-text-secondary)', fontWeight: 600 }}>{unit}</span>}
        </Flex>
      )}
      {footnote && (
        <div style={{ marginTop: 6, fontSize: 13, lineHeight: 1.45, color: 'var(--app-text-secondary)', minHeight: 19 }}>{footnote}</div>
      )}
    </Card>
  )
}
