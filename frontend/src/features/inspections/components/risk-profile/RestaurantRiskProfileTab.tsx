import { Flex, Segmented, Skeleton } from 'antd'
import { useState } from 'react'
import { EmptyState } from '@/components/data-display/EmptyState'
import { TableCard } from '@/components/data-display/TableCard'
import { ErrorState } from '@/components/feedback/ErrorState'
import { OccurrenceHistoryModal } from '@/features/inspections/components/risk-profile/OccurrenceHistoryModal'
import { RestaurantRiskHero } from '@/features/inspections/components/risk-profile/RestaurantRiskHero'
import { RiskRow, type RiskTone } from '@/features/inspections/components/risk-profile/RiskRow'
import { useRestaurantRiskProfile } from '@/features/inspections/hooks/useRiskProfile'
import type { CriterionRiskProfileItem, RestaurantRiskProfileResponse } from '@/features/inspections/risk-profile.types'
import { criterionRiskState, type CriterionRiskStatus, type EscalationRuleInfo } from '@/features/inspections/utils/criterion-risk-state'
import { useCurrentEscalationRule } from '@/features/organizations/hooks/useCurrentEscalationRule'
import { useOrgUnits } from '@/features/organizations/hooks/useOrganizations'

export interface RestaurantRiskProfileTabProps {
  initialRestaurantId?: number
}

type ListFilter = 'all' | 'escalated' | 'near' | 'open'

/** Thang mức ảnh hưởng 1–5; mức trần nâng thật lấy từ quy tắc đang áp dụng. */
const IMPACT_SCALE_MAX = 5

/** Thứ tự cũng là thứ tự xếp trong danh sách: việc đáng lo lên trước. */
const STATE: Record<CriterionRiskStatus, { order: number; label: string; tone: RiskTone }> = {
  ESCALATED: { order: 0, label: 'Đang nâng mức', tone: 'danger' },
  NEAR: { order: 1, label: 'Sắp nâng mức', tone: 'warning' },
  CAPPED: { order: 2, label: 'Mức cao nhất', tone: 'calm' },
  WATCH: { order: 3, label: 'Theo dõi', tone: 'calm' },
  CLEAR: { order: 4, label: 'Đã ổn', tone: 'calm' },
}

function ruleSentence(d: RestaurantRiskProfileResponse): string {
  if (!d.escalationThreshold) return 'Chưa cấu hình quy tắc nâng mức khi lỗi lặp lại.'
  const scope = d.customEscalation ? 'Nhà hàng này có quy tắc riêng: tiêu chí' : 'Tiêu chí'
  return `${scope} lỗi đủ ${d.escalationThreshold} lần trong ${d.periodMonths} tháng sẽ bị nâng ${d.stepIncrease ?? 1} mức. ${d.resetPeriodMonths} tháng liền không lỗi thì về mức gốc.`
}

export function RestaurantRiskProfileTab({ initialRestaurantId }: RestaurantRiskProfileTabProps) {
  const restaurants = useOrgUnits({ unitType: 'RESTAURANT', page: 0, size: 200, active: true })
  const restList = restaurants.data?.items ?? []

  const [restaurantId, setRestaurantId] = useState<number | undefined>(initialRestaurantId)
  const [asOfDate, setAsOfDate] = useState<string | undefined>(undefined)
  const [filter, setFilter] = useState<ListFilter>('all')
  const [selected, setSelected] = useState<CriterionRiskProfileItem | undefined>(undefined)

  const activeRestId = restaurantId ?? restList[0]?.id
  const { data, isPending, isError, refetch } = useRestaurantRiskProfile(activeRestId, asOfDate)

  const maxImpact = useCurrentEscalationRule()?.maxImpact ?? IMPACT_SCALE_MAX
  const rule: EscalationRuleInfo = { threshold: data?.escalationThreshold, step: data?.stepIncrease, maxImpact }

  const rows = (data?.criteria ?? [])
    .map((item) => ({ item, state: criterionRiskState(item, rule) }))
    .sort((a, b) => STATE[a.state.status].order - STATE[b.state.status].order || b.item.frequencyInPeriod - a.item.frequencyInPeriod)
  const groups = {
    all: rows,
    escalated: rows.filter((r) => r.item.isEscalated),
    near: rows.filter((r) => r.state.status === 'NEAR'),
    open: rows.filter((r) => r.item.openFindingsCount > 0),
  }

  return (
    <Flex vertical gap={16}>
      <RestaurantRiskHero
        data={data}
        restaurants={restList}
        restaurantId={activeRestId}
        asOfDate={asOfDate}
        escalatedCount={groups.escalated.length}
        nearCount={groups.near.length}
        occurrenceCount={rows.reduce((sum, r) => sum + r.item.frequencyInPeriod, 0)}
        onRestaurantChange={(id) => {
          setRestaurantId(id)
          setFilter('all')
        }}
        onDateChange={setAsOfDate}
      />

      <TableCard>
        <div className="risk-head">
          <div className="risk-head__text">
            <div className="risk-head__title">Tiêu chí từng bị lỗi</div>
            {data && <div className="risk-head__rule">{ruleSentence(data)}</div>}
          </div>
          {rows.length > 0 && (
            <Segmented
              value={filter}
              onChange={setFilter}
              options={[
                { value: 'all', label: `Tất cả ${rows.length}` },
                { value: 'escalated', label: `Đang nâng ${groups.escalated.length}` },
                { value: 'near', label: `Sắp nâng ${groups.near.length}` },
                { value: 'open', label: `Chưa xong ${groups.open.length}` },
              ]}
            />
          )}
        </div>

        {isError ? <ErrorState onRetry={() => void refetch()} />
          : isPending ? <Skeleton active title={false} paragraph={{ rows: 5 }} className="risk-loading" />
          : groups[filter].length === 0 ? <EmptyState description={rows.length ? 'Không có tiêu chí nào thuộc nhóm này' : 'Nhà hàng chưa có tiêu chí nào bị lỗi'} />
          : (
            <ul className="risk-list">
              {groups[filter].map(({ item, state }) => (
                <RiskRow
                  key={item.criterionId}
                  name={item.criterionName}
                  sub={`${item.criterionCode} · ${item.groupName || 'Dùng chung'}`}
                  count={item.frequencyInPeriod}
                  threshold={rule.threshold}
                  last={item.lastViolationDate}
                  base={item.baseImpact}
                  effective={item.effectiveImpact}
                  tone={STATE[state.status].tone}
                  state={STATE[state.status].label}
                  hint={state.hint}
                  openCount={item.openFindingsCount}
                  onClick={item.occurrences.length ? () => setSelected(item) : undefined}
                />
              ))}
            </ul>
          )}
      </TableCard>

      <OccurrenceHistoryModal criterion={selected} onClose={() => setSelected(undefined)} />
    </Flex>
  )
}
