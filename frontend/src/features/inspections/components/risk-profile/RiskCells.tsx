import { ArrowRightOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'
import { StatusBadge, type BadgeTone } from '@/components/data-display/StatusBadge'
import { ImpactTag } from '@/features/criteria/components/ImpactTag'
import type { CriterionRiskState, CriterionRiskStatus } from '@/features/inspections/utils/criterion-risk-state'
import { formatDate } from '@/utils/format-date'

const STATUS_META: Record<CriterionRiskStatus, { label: string; tone: BadgeTone }> = {
  ESCALATED: { label: 'Đang nâng mức', tone: 'danger' },
  NEAR: { label: 'Sắp nâng mức', tone: 'warning' },
  CAPPED: { label: 'Mức cao nhất', tone: 'default' },
  WATCH: { label: 'Theo dõi', tone: 'default' },
  CLEAR: { label: 'Đã ổn', tone: 'success' },
}

/** Ô hai dòng chuẩn của trang rủi ro: dòng chính và dòng phụ xám. */
export function RiskCell({ main, sub }: { main: ReactNode; sub?: ReactNode }) {
  return (
    <div className="risk-cell">
      <div className="risk-cell__main">{main}</div>
      {sub && <div className="risk-cell__sub">{sub}</div>}
    </div>
  )
}

/** Mức ảnh hưởng (thang 1–5): bị nâng thì hiện mức gốc → mức hiện tại. */
export function RiskImpact({ base, effective }: { base: number; effective: number }) {
  return (
    <span className="risk-impact">
      <ImpactTag value={base} />
      {effective !== base && (
        <>
          <ArrowRightOutlined aria-label="nâng lên" />
          <ImpactTag value={effective} />
        </>
      )}
    </span>
  )
}

/** Số lần lỗi trong kỳ và ngày lỗi gần nhất. */
export function RiskCount({ count, last }: { count: number; last?: string }) {
  return <RiskCell main={`${count} lần`} sub={last && `Gần nhất ${formatDate(last)}`} />
}

export function RiskStateCell({ state }: { state: CriterionRiskState }) {
  return <RiskCell main={<StatusBadge status={state.status} meta={STATUS_META} />} sub={state.hint} />
}
