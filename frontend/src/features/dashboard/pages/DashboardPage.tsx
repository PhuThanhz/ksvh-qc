import { Flex } from 'antd'
import { useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { PageContainer } from '@/components/layout/PageContainer'
import { ApprovalQueueSection } from '@/features/dashboard/components/ApprovalQueueSection'
import { CatalogSection } from '@/features/dashboard/components/CatalogSection'
import { DashboardPeriodPicker } from '@/features/dashboard/components/DashboardPeriodPicker'
import { OperationsSection } from '@/features/dashboard/components/OperationsSection'
import { SectionTitle } from '@/features/dashboard/components/SectionTitle'
import { periodFromParams, periodToParams } from '@/features/dashboard/dashboard.period'
import { PERMISSIONS, usePermission } from '@/permissions'

/** Trang Tổng quan: việc cần xử lý trước, diễn biến trong kỳ, danh mục ở cuối. */
export function DashboardPage() {
  const { canAny } = usePermission()
  const canOps = canAny([PERMISSIONS.REPORT.READ, PERMISSIONS.INSPECTION.READ_ALL])
  const canApprove = canAny([PERMISSIONS.PLAN.APPROVE, PERMISSIONS.FINDING.CONCLUDE_APPEAL])
  const [searchParams, setSearchParams] = useSearchParams()
  const period = useMemo(() => periodFromParams(searchParams), [searchParams])

  const queue = canApprove && (
    <>
      <SectionTitle>Chờ bạn xử lý</SectionTitle>
      <ApprovalQueueSection />
    </>
  )

  return (
    <PageContainer
      title="Tổng quan vận hành"
      // Đổi các số "trong kỳ"; nhóm "Hiện tại" (lỗi đang mở, quá hạn, rủi ro) không phụ thuộc kỳ.
      extra={canOps ? <DashboardPeriodPicker value={period} onChange={(p) => setSearchParams(periodToParams(p), { replace: true })} /> : undefined}
    >
      <Flex vertical gap={20} style={{ paddingBottom: 24 }}>
        {canOps ? <OperationsSection period={period}>{queue}</OperationsSection> : queue}

        {/* Cuối trang: quy mô danh mục. Biểu đồ cơ cấu tiêu chí chỉ hiện cho người không xem số liệu vận hành. */}
        <SectionTitle>Danh mục hệ thống</SectionTitle>
        <CatalogSection showCharts={!canOps} />
      </Flex>
    </PageContainer>
  )
}
