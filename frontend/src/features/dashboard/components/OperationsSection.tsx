import {
  AlertOutlined,
  ClockCircleOutlined,
  FireOutlined,
} from '@ant-design/icons'
import { Col, Row } from 'antd'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { KpiBand, KpiItem } from '@/components/data-display/KpiBand'
import { ErrorState } from '@/components/feedback/ErrorState'
import { ROUTES } from '@/constants/routes'
import { useRiskLevels } from '@/features/criteria/hooks/useRiskConfig'
import { formatNumber } from '@/features/dashboard/components/chart-utils'
import { HorizontalBarChart } from '@/features/dashboard/components/HorizontalBarChart'
import { PeriodKpis } from '@/features/dashboard/components/PeriodKpis'
import { RestaurantComplianceChart } from '@/features/dashboard/components/RestaurantComplianceChart'
import { RiskLevelChart } from '@/features/dashboard/components/RiskLevelChart'
import { RiskRestaurantList } from '@/features/dashboard/components/RiskRestaurantList'
import { SectionTitle } from '@/features/dashboard/components/SectionTitle'
import { TrendChart } from '@/features/dashboard/components/TrendChart'
import type { DashboardPeriod } from '@/features/dashboard/dashboard.period'
import { useDashboard } from '@/features/dashboard/hooks/useDashboard'
import type { FindingFocus } from '@/types/finding-focus.types'

/** Phần vận hành: biểu đồ và kết quả trong kỳ → tình trạng hiện tại → hàng chờ duyệt (children) → nhà hàng cần ưu tiên → chi tiết trong kỳ. */
export function OperationsSection({ period, children }: { period: DashboardPeriod; children?: ReactNode }) {
  const navigate = useNavigate()
  const dash = useDashboard(period, true)
  const label = period.label
  const levels = useRiskLevels()
  const d = dash.data
  const k = d?.kpis
  const loading = dash.isLoading
  // Lỗi đã đóng / đã bỏ thường rất nhiều, vẽ chung sẽ che các bước đang xử lý → chỉ vẽ bước đang xử lý, ghi số đã xong ở dòng phụ
  const DONE = new Set(['CLOSED', 'DISMISSED'])
  const statuses = d?.findingsByStatus ?? []
  const inProgress = statuses.filter((s) => !DONE.has(s.key))
  const doneSummary = statuses.filter((s) => DONE.has(s.key)).map((s) => `${s.label.toLowerCase()} ${s.count}`).join(' · ') || 'chưa có lỗi đóng'

  if (dash.isError && !d) {
    return <ErrorState description="Không tải được số liệu tổng quan." onRetry={() => void dash.refetch()} />
  }

  const overdue = k?.overdueFindings ?? 0
  const highRisk = k?.highRiskFindings ?? 0
  const findingsLink = (focus: FindingFocus) => `${ROUTES.admin.findings}?focus=${focus}`

  return (
    <>
      <PeriodKpis kpis={k} period={period} loading={loading}>
        <Row gutter={[16, 16]}>
          <Col xs={24} xl={16}>
            <TrendChart data={d?.trend} loading={loading} />
          </Col>
          <Col xs={24} xl={8}>
            <RiskLevelChart data={d?.openByRiskLevel} levels={levels.data} loading={loading || levels.isLoading} />
          </Col>
        </Row>
      </PeriodKpis>

      {/* Không đổi theo kỳ: tình trạng ngay lúc này */}
      <SectionTitle>Hiện tại</SectionTitle>
      <KpiBand>
        <KpiItem
          label="Đã quá hạn"
          icon={<ClockCircleOutlined />}
          tone={overdue > 0 ? 'critical' : 'good'}
          loading={loading}
          value={formatNumber(overdue)}
          unit="lỗi"
          footnote={overdue > 0 ? 'Từng quá hạn, chưa đóng' : 'Không có lỗi nào quá hạn'}
          onClick={() => navigate(findingsLink('OVERDUE'))}
        />
        <KpiItem
          label="Rủi ro cao"
          icon={<FireOutlined />}
          tone={highRisk > 0 ? 'critical' : 'good'}
          loading={loading}
          value={formatNumber(highRisk)}
          unit="lỗi"
          footnote="Mức M3 và M4 đang mở"
          onClick={() => navigate(findingsLink('HIGH_RISK'))}
        />
        <KpiItem
          label="Lỗi đang mở"
          icon={<AlertOutlined />}
          tone="warning"
          loading={loading}
          value={formatNumber(k?.openFindings ?? 0)}
          unit="lỗi"
          footnote="Tất cả lỗi chưa đóng"
          onClick={() => navigate(findingsLink('ACTIVE'))}
        />
      </KpiBand>

      {children}

      {/* Nhà hàng cần ưu tiên và lỗi đang kẹt ở bước nào */}
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <RiskRestaurantList
            data={d?.topRestaurants}
            loading={loading}
            onSelect={(r) => navigate(`${findingsLink('ACTIVE')}&restaurantId=${r.id}`)}
          />
        </Col>
        <Col xs={24} xl={8}>
          <HorizontalBarChart
            title="Lỗi đang ở bước nào"
            subtitle={`Phát sinh trong ${label} · ${doneSummary}`}
            valueName="Số lỗi"
            loading={loading}
            emptyText="Không có lỗi phát sinh trong kỳ còn đang xử lý"
            rows={inProgress.map((s) => ({ label: s.label, value: s.count }))}
          />
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        <Col xs={24} xl={12}>
          <RestaurantComplianceChart
            data={d?.restaurantCompliance}
            periodLabel={label}
            loading={loading}
            onSelectRestaurant={(r) => navigate(`${ROUTES.admin.inspections}?restaurantId=${r.id}`)}
            onViewAll={() => navigate(ROUTES.admin.reports)}
          />
        </Col>
        <Col xs={24} xl={12}>
          <HorizontalBarChart
            title="Tiêu chí vi phạm nhiều nhất"
            subtitle={`Số lỗi trong ${label} (không tính lỗi bị bác)`}
            valueName="Số lỗi"
            loading={loading}
            emptyText="Chưa có lỗi nào trong kỳ"
            rows={(d?.topCriteria ?? []).map((c) => ({ label: c.label, value: c.count, hint: c.key }))}
          />
        </Col>
      </Row>
    </>
  )
}
