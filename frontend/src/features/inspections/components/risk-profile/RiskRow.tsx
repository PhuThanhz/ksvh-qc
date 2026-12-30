import { ArrowRightOutlined, RightOutlined } from '@ant-design/icons'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import { formatDate } from '@/utils/format-date'

/** Quá số này thì chấm tròn không còn đếm được bằng mắt, chỉ ghi số. */
const MAX_DOTS = 6

export type RiskTone = 'danger' | 'warning' | 'calm'

export interface RiskRowProps {
  name: string
  /** Mã và nhóm tiêu chí. */
  sub: string
  count: number
  /** Số lần lỗi thì bị nâng mức; không có thì không vẽ thước. */
  threshold?: number | null
  last?: string
  base: number
  effective: number
  tone: RiskTone
  state: string
  hint: string
  openCount?: number
  onClick?: () => void
}

/** Thước đếm: mỗi chấm là một lần lỗi, đầy thước là bị nâng mức. */
function RiskMeter({ count, threshold }: { count: number; threshold: number }) {
  return (
    <span className="risk-meter" aria-hidden="true">
      {Array.from({ length: threshold }, (_, i) => <i key={i} data-on={i < count || undefined} />)}
    </span>
  )
}

/** Một tiêu chí từng bị lỗi: đã lỗi mấy lần, gần tới ngưỡng nâng mức chưa và điều gì xảy ra tiếp theo. */
export function RiskRow({ name, sub, count, threshold, last, base, effective, tone, state, hint, openCount = 0, onClick }: RiskRowProps) {
  const hasMeter = !!threshold && threshold <= MAX_DOTS
  return (
    <li>
      <button type="button" className={`risk-row-item risk-row-item--${tone}`} onClick={onClick} disabled={!onClick}>
        <span className="risk-row-item__name">
          <b>{name}</b>
          <small>{sub}{openCount > 0 && <em> · {openCount} lỗi chưa xử lý xong</em>}</small>
        </span>
        <span className="risk-row-item__count">
          <b>{hasMeter && <RiskMeter count={count} threshold={threshold} />}{threshold ? `${count}/${threshold} lần` : `${count} lần`}</b>
          <small>{last ? `Gần nhất ${formatDate(last)}` : 'Không lỗi trong kỳ'}</small>
        </span>
        <span className="risk-row-item__state">
          <b>{state}</b>
          <small>{hint}</small>
        </span>
        <span className="risk-row-item__impact">
          <ImpactTag value={base} />
          {effective !== base && <><ArrowRightOutlined aria-label="nâng lên" /><ImpactTag value={effective} /></>}
        </span>
        <RightOutlined className="risk-row-item__chevron" aria-hidden />
      </button>
    </li>
  )
}
