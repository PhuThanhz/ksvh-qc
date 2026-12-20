import {
  AlertOutlined,
  CalendarOutlined,
  RiseOutlined,
  ShopOutlined,
  WarningOutlined,
} from '@ant-design/icons'
import { DatePicker, Flex, Segmented, Select } from 'antd'
import dayjs from 'dayjs'
import { useState } from 'react'
import { KpiBand, KpiItem } from '@/components/data-display/KpiBand'
import { TableCard } from '@/components/data-display/TableCard'
import { CriterionRiskTable } from '@/features/inspections/components/risk-profile/CriterionRiskTable'
import { OccurrenceHistoryModal } from '@/features/inspections/components/risk-profile/OccurrenceHistoryModal'
import { useRestaurantRiskProfile } from '@/features/inspections/hooks/useRiskProfile'
import type { CriterionRiskProfileItem, RestaurantRiskProfileResponse } from '@/features/inspections/risk-profile.types'
import { criterionRiskState, type EscalationRuleInfo } from '@/features/inspections/utils/criterion-risk-state'
import { useCurrentEscalationRule } from '@/features/organizations/hooks/useCurrentEscalationRule'
import { useOrgUnits } from '@/features/organizations/hooks/useOrganizations'
import { formatDate } from '@/utils/format-date'
import { matchesSearch } from '@/utils/search-text'

export interface RestaurantRiskProfileTabProps {
  initialRestaurantId?: number
}

type TableFilter = 'all' | 'escalated' | 'near' | 'open'

/** Thang mức ảnh hưởng 1–5; mức trần nâng thật lấy từ quy tắc đang áp dụng. */
const IMPACT_SCALE_MAX = 5

function ruleSentence(d: RestaurantRiskProfileResponse): string {
  if (!d.escalationThreshold) return 'Chưa cấu hình quy tắc nâng mức khi lỗi lặp lại.'
  const scope = d.customEscalation ? 'Nhà hàng này có quy tắc riêng: tiêu chí' : 'Tiêu chí'
  return `${scope} lỗi đủ ${d.escalationThreshold} lần trong ${d.periodMonths} tháng sẽ bị nâng ${d.stepIncrease ?? 1} mức. ${d.resetPeriodMonths} tháng liền không lỗi thì về mức gốc.`
}

export function RestaurantRiskProfileTab({ initialRestaurantId }: RestaurantRiskProfileTabProps) {
  const restaurants = useOrgUnits({ unitType: 'RESTAURANT', page: 0, size: 200, active: true })
  const restList = restaurants.data?.items ?? []

  const [restaurantId, setRestaurantId] = useState<number | undefined>(initialRestaurantId ?? restList[0]?.id)
  const [asOfDate, setAsOfDate] = useState<string | undefined>(undefined)
  const [tableFilter, setTableFilter] = useState<TableFilter>('all')
  const [selectedCriterion, setSelectedCriterion] = useState<CriterionRiskProfileItem | undefined>(undefined)

  const activeRestId = restaurantId ?? restList[0]?.id
  const { data, isLoading } = useRestaurantRiskProfile(activeRestId, asOfDate)

  const criteria = data?.criteria ?? []
  const maxImpact = useCurrentEscalationRule()?.maxImpact ?? IMPACT_SCALE_MAX
  const rule: EscalationRuleInfo = { threshold: data?.escalationThreshold, step: data?.stepIncrease, maxImpact }

  const escalated = criteria.filter((c) => c.isEscalated)
  const near = criteria.filter((c) => criterionRiskState(c, rule).status === 'NEAR')
  const open = criteria.filter((c) => c.openFindingsCount > 0)
  const escalatedCount = escalated.length
  const nearCount = near.length
  const openCount = open.length
  const occurrenceCount = criteria.reduce((sum, c) => sum + c.frequencyInPeriod, 0)
  const visibleCriteria = { all: criteria, escalated, near, open }[tableFilter]

  return (
    <Flex vertical gap={16}>
      <div className="risk-picker">
        <Select
          aria-label="Nhà hàng"
          placeholder="Chọn nhà hàng"
          showSearch
          value={activeRestId}
          onChange={(id) => {
            setRestaurantId(id)
            setTableFilter('all')
          }}
          className="risk-picker__restaurant"
          prefix={<ShopOutlined />}
          filterOption={(input, opt) => matchesSearch(String(opt?.label ?? ''), input)}
          options={restList.map((r) => ({ value: r.id, label: `${r.name} · ${r.code}` }))}
        />
        <DatePicker
          aria-label="Xem tại ngày"
          value={asOfDate ? dayjs(asOfDate) : null}
          placeholder="Tính đến hôm nay"
          format="DD/MM/YYYY"
          onChange={(d) => setAsOfDate(d ? d.format('YYYY-MM-DD') : undefined)}
          className="risk-picker__date"
        />
        {data && (
          <div className="risk-picker__info">
            <div>Cửa hàng trưởng <strong>{data.storeManagerName || 'Chưa gán'}</strong></div>
            {data.companyName && <div className="risk-picker__company">{data.companyName}</div>}
          </div>
        )}
      </div>

      <KpiBand>
        <KpiItem
          label="Đang nâng mức"
          value={escalatedCount}
          unit="tiêu chí"
          icon={<RiseOutlined />}
          tone={escalatedCount > 0 ? 'critical' : 'neutral'}
          loading={isLoading}
          footnote="Lỗi lặp lại nhiều lần"
        />
        <KpiItem
          label="Sắp nâng mức"
          value={nearCount}
          unit="tiêu chí"
          icon={<WarningOutlined />}
          tone={nearCount > 0 ? 'warning' : 'neutral'}
          loading={isLoading}
          footnote="Thêm 1 lần là nâng"
        />
        <KpiItem
          label="Lỗi chưa xong"
          value={data?.totalActiveFindings ?? 0}
          unit="lỗi"
          icon={<AlertOutlined />}
          tone={(data?.totalActiveFindings ?? 0) > 0 ? 'warning' : 'neutral'}
          loading={isLoading}
          footnote="Đang chờ xử lý"
        />
        <KpiItem
          label={data ? `Lỗi trong ${data.periodMonths} tháng` : 'Lỗi trong kỳ'}
          value={occurrenceCount}
          unit="lần"
          icon={<CalendarOutlined />}
          loading={isLoading}
          footnote={data ? `Tính từ ${formatDate(data.periodStart)}` : undefined}
        />
      </KpiBand>

      <TableCard>
        <div className="risk-head">
          <div className="risk-head__text">
            <div className="risk-head__title">Tiêu chí từng bị lỗi</div>
            {data && <div className="risk-head__rule">{ruleSentence(data)}</div>}
          </div>
          <Segmented
            value={tableFilter}
            onChange={setTableFilter}
            options={[
              { value: 'all', label: `Tất cả ${criteria.length}` },
              { value: 'escalated', label: `Đang nâng mức ${escalatedCount}` },
              { value: 'near', label: `Sắp nâng mức ${nearCount}` },
              { value: 'open', label: `Chưa xong ${openCount}` },
            ]}
          />
        </div>

        <CriterionRiskTable
          criteria={visibleCriteria}
          isLoading={isLoading}
          rule={rule}
          onSelectCriterion={setSelectedCriterion}
        />
      </TableCard>

      <OccurrenceHistoryModal
        open={!!selectedCriterion}
        criterion={selectedCriterion}
        onClose={() => setSelectedCriterion(undefined)}
      />
    </Flex>
  )
}
