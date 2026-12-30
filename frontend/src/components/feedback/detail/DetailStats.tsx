import type { CSSProperties, ReactNode } from 'react'

export type DetailStatTone = 'default' | 'good' | 'warning' | 'danger' | 'info'

export interface DetailStat {
  label: ReactNode
  value: ReactNode
  hint?: ReactNode
  tone?: DetailStatTone
}

/** Các số chính của bản ghi trên một dải liền, ngăn nhau bằng vạch mảnh; thường nằm ở đáy DetailHero. */
export function DetailStats({ items }: { items: DetailStat[] }) {
  return (
    <dl className="detail-facts" style={{ '--cols': items.length } as CSSProperties}>
      {items.map((s, i) => (
        <div key={i} className={`detail-fact detail-fact--${s.tone ?? 'default'}`}>
          <dt>{s.label}</dt>
          <dd className="detail-fact__value">{s.value}</dd>
          {s.hint && <dd className="detail-fact__hint">{s.hint}</dd>}
        </div>
      ))}
    </dl>
  )
}
