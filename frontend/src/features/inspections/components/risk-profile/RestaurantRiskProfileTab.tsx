import {
  AlertOutlined,
  BankOutlined,
  CalendarOutlined,
  CheckCircleOutlined,
  FireOutlined,
  ShopOutlined,
  UserOutlined,
} from '@ant-design/icons'
import { Col, DatePicker, Flex, Row, Segmented, Select } from 'antd'
import dayjs from 'dayjs'
import { useMemo, useState } from 'react'
import { KpiCard } from '@/components/data-display/KpiCard'
import { TableCard } from '@/components/data-display/TableCard'
import { CriterionRiskTable } from '@/features/inspections/components/risk-profile/CriterionRiskTable'
import { OccurrenceHistoryModal } from '@/features/inspections/components/risk-profile/OccurrenceHistoryModal'
import { useRestaurantRiskProfile } from '@/features/inspections/hooks/useRiskProfile'
import type { CriterionRiskProfileItem } from '@/features/inspections/risk-profile.types'
import { useOrgUnits } from '@/features/organizations/hooks/useOrganizations'
import { formatDate } from '@/utils/format-date'
import { matchesSearch } from '@/utils/search-text'

export interface RestaurantRiskProfileTabProps {
  initialRestaurantId?: number
}

type TableFilter = 'all' | 'escalated' | 'open'

export function RestaurantRiskProfileTab({ initialRestaurantId }: RestaurantRiskProfileTabProps) {
  const restaurants = useOrgUnits({ unitType: 'RESTAURANT', page: 0, size: 200, active: true })
  const restList = restaurants.data?.items ?? []

  const [restaurantId, setRestaurantId] = useState<number | undefined>(initialRestaurantId ?? restList[0]?.id)
  const [asOfDate, setAsOfDate] = useState<string | undefined>(undefined)
  const [tableFilter, setTableFilter] = useState<TableFilter>('all')
  const [selectedCriterion, setSelectedCriterion] = useState<CriterionRiskProfileItem | undefined>(undefined)

  const activeRestId = restaurantId ?? restList[0]?.id
  const { data, isLoading } = useRestaurantRiskProfile(activeRestId, asOfDate)

  const criteria = useMemo(() => data?.criteria ?? [], [data?.criteria])
  const escalatedCount = useMemo(() => criteria.filter((c) => c.isEscalated).length, [criteria])
  const openCount = useMemo(() => criteria.filter((c) => c.openFindingsCount > 0).length, [criteria])

  const visibleCriteria = useMemo(() => {
    if (tableFilter === 'escalated') return criteria.filter((c) => c.isEscalated)
    if (tableFilter === 'open') return criteria.filter((c) => c.openFindingsCount > 0)
    return criteria
  }, [criteria, tableFilter])

  return (
    <Flex vertical gap={16}>
      {/* Thanh chọn nhà hàng & ngày đối chiếu gọn 1 hàng */}
      <div
        style={{
          padding: '14px 18px',
          borderRadius: 16,
          background: 'rgba(255, 255, 255, 0.94)',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          boxShadow: '0 4px 16px -6px rgba(15, 23, 42, 0.08)',
        }}
      >
        <Flex wrap="wrap" gap={12} align="center" justify="space-between">
          <Flex wrap="wrap" gap={10} align="center">
            <Select
              placeholder="Chọn nhà hàng xem hồ sơ rủi ro"
              showSearch
              value={activeRestId}
              onChange={(id) => {
                setRestaurantId(id)
                setTableFilter('all')
              }}
              style={{ width: 340, maxWidth: '100%' }}
              prefix={<ShopOutlined style={{ color: '#64748b' }} />}
              filterOption={(input, opt) => matchesSearch(String(opt?.label ?? ''), input)}
              options={restList.map((r) => ({ value: r.id, label: `${r.code} – ${r.name}` }))}
            />

            <DatePicker
              value={asOfDate ? dayjs(asOfDate) : null}
              placeholder="Tính đến hôm nay"
              format="DD/MM/YYYY"
              onChange={(d) => setAsOfDate(d ? d.format('YYYY-MM-DD') : undefined)}
              style={{ width: 170 }}
            />
          </Flex>

          {data && (
            <Flex wrap="wrap" gap={14} align="center" style={{ fontSize: 13, color: '#475569' }}>
              {data.companyName && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, maxWidth: 300 }}>
                  <BankOutlined style={{ color: '#64748b', flex: 'none' }} />
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {data.companyName}
                  </span>
                </span>
              )}
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <UserOutlined style={{ color: '#64748b' }} />
                <span>
                  CHT: <strong style={{ color: '#0f172a' }}>{data.storeManagerName || 'Chưa gán'}</strong>
                </span>
              </span>
            </Flex>
          )}
        </Flex>
      </div>

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            label="Tiêu chí đang nâng mức"
            value={data?.totalEscalatedCriteria ?? 0}
            icon={<FireOutlined />}
            tone={(data?.totalEscalatedCriteria ?? 0) > 0 ? 'critical' : 'neutral'}
            loading={isLoading}
            footnote="Cần theo dõi sát để hoàn nguyên"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            label="Lỗi đang xử lý / mở"
            value={data?.totalActiveFindings ?? 0}
            icon={<AlertOutlined />}
            tone={(data?.totalActiveFindings ?? 0) > 0 ? 'warning' : 'good'}
            loading={isLoading}
            footnote="Chờ phản hồi & đang khắc phục"
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            label="Kỳ đếm tần suất"
            value={data?.periodMonths != null ? `${data.periodMonths} tháng` : '—'}
            icon={<CalendarOutlined />}
            tone="blue"
            loading={isLoading}
            footnote={data?.periodStart ? `Tính từ ${formatDate(data.periodStart)}` : undefined}
          />
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <KpiCard
            label="Điều kiện hạ mức"
            value={data?.resetPeriodMonths != null ? `${data.resetPeriodMonths} tháng` : '—'}
            icon={<CheckCircleOutlined />}
            tone="good"
            loading={isLoading}
            footnote={
              data
                ? `${data.customEscalation ? 'Ngưỡng riêng' : 'Quy tắc chung'}${
                    data.escalationThreshold != null ? ` · từ lần ${data.escalationThreshold}` : ''
                  }${data.stepIncrease != null ? ` (+${data.stepIncrease} bậc)` : ''}`
                : 'Liên tục không phát sinh lỗi'
            }
          />
        </Col>
      </Row>

      <TableCard>
        <Flex
          wrap="wrap"
          justify="space-between"
          align="center"
          gap={12}
          style={{ padding: '14px 20px', borderBottom: '1px solid rgba(15, 23, 42, 0.06)' }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#0f172a' }}>
              Chi tiết tiêu chí vi phạm — {data?.restaurantName || 'Nhà hàng'}
            </div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Ghi nhận <strong>{criteria.length}</strong> tiêu chí có phát sinh lỗi trong kỳ theo dõi
            </div>
          </div>

          <Segmented
            size="small"
            value={tableFilter}
            onChange={(val) => setTableFilter(val as TableFilter)}
            options={[
              { value: 'all', label: `Tất cả (${criteria.length})` },
              { value: 'escalated', label: `Đang nâng mức (${escalatedCount})` },
              { value: 'open', label: `Còn lỗi mở (${openCount})` },
            ]}
          />
        </Flex>

        <CriterionRiskTable
          criteria={visibleCriteria}
          isLoading={isLoading}
          resetPeriodMonths={data?.resetPeriodMonths}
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
