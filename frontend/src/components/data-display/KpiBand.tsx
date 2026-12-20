import { RightOutlined } from '@ant-design/icons'
import { Skeleton } from 'antd'
import { Children, type CSSProperties, type ReactNode } from 'react'

export type KpiTone = 'neutral' | 'blue' | 'critical' | 'good' | 'warning'

export interface KpiItemProps {
  label: string
  value: ReactNode
  unit?: string
  icon: ReactNode
  tone?: KpiTone
  /** Dòng phụ dưới nhãn (so sánh, ghi chú). */
  footnote?: ReactNode
  loading?: boolean
  onClick?: () => void
}

/** Dải số liệu liền một khối, các số ngăn nhau bằng vạch mảnh (thay cho dãy hộp rời). */
export function KpiBand({ children, columns }: { children: ReactNode; /** Số cột khi đủ rộng; mặc định bằng số phần tử. */ columns?: number }) {
  const count = columns ?? Children.count(children)
  return (
    <div className="kpi-band" style={{ '--cols': count, '--cols-md': count > 4 ? 3 : count } as CSSProperties}>
      {children}
    </div>
  )
}

/** Một số trong KpiBand: biểu tượng tròn bên trái, số lớn, nhãn và dòng phụ. Bấm được nếu có onClick. */
export function KpiItem({ label, value, unit, icon, tone = 'neutral', footnote, loading, onClick }: KpiItemProps) {
  const content = (
    <>
      <span className={`kpi-item__icon kpi-item__icon--${tone}`} aria-hidden>{icon}</span>
      <span className="kpi-item__body">
        <span className="kpi-item__label">
          {label}
          {onClick && <RightOutlined />}
        </span>
        {loading ? (
          <Skeleton.Input active size="small" style={{ width: 80, minWidth: 80 }} />
        ) : (
          <span className="kpi-item__value">
            {value}
            {unit && <small>{unit}</small>}
          </span>
        )}
        {footnote && <span className="kpi-item__note">{footnote}</span>}
      </span>
    </>
  )
  return onClick ? (
    <button type="button" className="kpi-item kpi-item--link" onClick={onClick}>{content}</button>
  ) : (
    <div className="kpi-item">{content}</div>
  )
}
