import { DatePicker, Skeleton } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { EmptyState } from '@/components/data-display/EmptyState'
import { TableCard } from '@/components/data-display/TableCard'
import { ErrorState } from '@/components/feedback/ErrorState'
import { RestaurantLogo } from '@/features/inspections/components/mobile/RestaurantLogo'
import { RiskRow } from '@/features/inspections/components/risk-profile/RiskRow'
import { useEscalatedCriteria } from '@/features/inspections/hooks/useRiskProfile'
import type { EscalatedCriterionSummary } from '@/features/inspections/risk-profile.types'
import { formatDate } from '@/utils/format-date'

export interface SystemEscalatedCriteriaTabProps {
  onSelectRestaurant: (restaurantId: number) => void
}

/** Gom theo nhà hàng, nhà hàng nhiều tiêu chí bị nâng nhất lên đầu. */
function groupByRestaurant(items: EscalatedCriterionSummary[]): EscalatedCriterionSummary[][] {
  const groups = new Map<number, EscalatedCriterionSummary[]>()
  for (const item of items) {
    const list = groups.get(item.restaurantId)
    if (list) list.push(item)
    else groups.set(item.restaurantId, [item])
  }
  return [...groups.values()].sort((a, b) => b.length - a.length)
}

export function SystemEscalatedCriteriaTab({ onSelectRestaurant }: SystemEscalatedCriteriaTabProps) {
  const [asOfDate, setAsOfDate] = useState<string | undefined>(undefined)
  const { data, isPending, isError, refetch } = useEscalatedCriteria(asOfDate)
  const groups = useMemo(() => groupByRestaurant(data ?? []), [data])

  return (
    <TableCard>
      <div className="risk-head">
        <div className="risk-head__text">
          <div className="risk-head__title">
            {data?.length ? `${data.length} tiêu chí đang bị nâng mức ở ${groups.length} nhà hàng` : 'Tiêu chí đang bị nâng mức'}
          </div>
          <div className="risk-head__rule">Đã nâng thì giữ đến khi đủ số tháng liền không lỗi.</div>
        </div>
        <DatePicker
          aria-label="Xem tại ngày"
          value={asOfDate ? dayjs(asOfDate) : null}
          placeholder="Tính đến hôm nay"
          format="DD/MM/YYYY"
          onChange={(d) => setAsOfDate(d ? d.format('YYYY-MM-DD') : undefined)}
        />
      </div>

      {isError ? <ErrorState onRetry={() => void refetch()} />
        : isPending ? <Skeleton active title={false} paragraph={{ rows: 6 }} className="risk-loading" />
        : !groups.length ? <EmptyState description="Không có tiêu chí nào đang bị nâng mức" />
        : groups.map((items) => {
          const first = items[0]!
          return (
            <section key={first.restaurantId} className="risk-group">
              <h3 className="risk-group__head">
                <RestaurantLogo name={first.restaurantName} />
                <span><b>{first.restaurantName}</b><small>{first.restaurantCode} · {items.length} tiêu chí</small></span>
              </h3>
              <ul className="risk-list">
                {items.map((r) => (
                  <RiskRow
                    key={r.criterionId}
                    name={r.criterionName}
                    sub={`${r.criterionCode} · ${r.groupName || 'Dùng chung'}`}
                    count={r.frequencyInPeriod}
                    last={r.lastViolationDate}
                    base={r.baseImpact}
                    effective={r.effectiveImpact}
                    tone="calm"
                    state={`Về mức ${r.baseImpact} từ ${formatDate(r.expectedResetDate)}`}
                    hint={r.cleanMonthsCount > 0 ? `Đã ${r.cleanMonthsCount} tháng không lỗi` : 'Nếu không lỗi nữa'}
                    onClick={() => onSelectRestaurant(r.restaurantId)}
                  />
                ))}
              </ul>
            </section>
          )
        })}
    </TableCard>
  )
}
