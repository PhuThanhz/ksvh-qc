import { AlertOutlined, CheckCircleOutlined, CheckSquareOutlined, FileDoneOutlined } from '@ant-design/icons'
import type { ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { KpiBand, KpiItem } from '@/components/data-display/KpiBand'
import { ROUTES } from '@/constants/routes'
import { formatNumber } from '@/features/dashboard/components/chart-utils'
import { SectionTitle } from '@/features/dashboard/components/SectionTitle'
import { periodDates, type DashboardPeriod } from '@/features/dashboard/dashboard.period'
import type { Kpis } from '@/types/api.generated'
import { formatDecimal } from '@/utils/format-number'

/** Kết quả trong kỳ đang chọn: biểu đồ (children) ngay dưới tiêu đề kỳ, rồi tới các số tổng. */
export function PeriodKpis({ kpis: k, period, loading, children }: { kpis?: Kpis; period: DashboardPeriod; loading: boolean; children?: ReactNode }) {
  const navigate = useNavigate()
  const inspections = k?.periodInspections ?? 0
  return (
    <>
      <SectionTitle note={period.key ? periodDates(period.from, period.to) : undefined}>
        {period.key ? period.name : periodDates(period.from, period.to)}
      </SectionTitle>
      {children}
      <KpiBand>
        <KpiItem
          label="Phiếu đã nộp"
          icon={<FileDoneOutlined />}
          loading={loading}
          value={formatNumber(inspections)}
          footnote={inspections > 0 ? `Tại ${formatNumber(k?.periodRestaurants ?? 0)} nhà hàng` : 'Chưa có phiếu nào'}
        />
        <KpiItem
          label="Lỗi mới"
          icon={<AlertOutlined />}
          tone="warning"
          loading={loading}
          value={formatNumber(k?.periodFindings ?? 0)}
          unit="lỗi"
          footnote="Trong kỳ này"
        />
        <KpiItem
          label="Lỗi đã đóng"
          icon={<CheckSquareOutlined />}
          tone="good"
          loading={loading}
          value={formatNumber(k?.periodClosedFindings ?? 0)}
          unit="lỗi"
          footnote={k?.onTimeRate == null ? 'Nghiệm thu đạt trong kỳ' : `Đúng hạn ${formatDecimal(k.onTimeRate)}%`}
        />
        <KpiItem
          label="Tuân thủ"
          icon={<CheckCircleOutlined />}
          loading={loading}
          value={k?.complianceRate == null ? '—' : formatDecimal(k.complianceRate)}
          unit={k?.complianceRate == null ? undefined : '%'}
          footnote={k?.complianceRate == null ? 'Chưa có phiếu để tính' : 'Chuẩn từ 85%'}
          onClick={() => navigate(ROUTES.admin.reports)}
        />
      </KpiBand>
    </>
  )
}
