import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { QcFindingList } from './QcFindingList'
import { QcStoreHome } from './QcStoreHome'
import { StoreReportList } from './StoreReportList'
import type { StoreWork } from '@/features/inspections/hooks/useStoreWork'
import type { FindingResponse, InspectionResponse } from '@/features/inspections/inspection.types'
import { PERMISSIONS, usesStoreView } from '@/permissions'

const finding = (id: number, status: string) => ({
  id, status, restaurantName: 'Ushi Mania', criterionName: `Tiêu chí ${id}`, criterionCode: `TC${id}`, deadlineDate: `2030-01-0${id}`,
  riskLevelCode: 'M2', riskLevelName: 'Trung bình', inspectionCode: 'PK', description: '', violationCount: 1,
}) as unknown as FindingResponse
const report = (id: number, status: string) => ({
  id, status, code: `PK-${id}`, restaurantId: 1, restaurantName: 'Ushi Mania', topicNames: [], inspectionType: 'PERIODIC',
  inspectionMode: 'ON_SITE', inspectorName: 'Trần Văn Kiểm', submittedAt: `2026-12-0${id}T03:00:00Z`, passedCriteria: 5, failedCriteria: 0,
}) as unknown as InspectionResponse

const show = (node: ReactNode, url = '/qc') => render(
  <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { enabled: false } } })}>
    <MemoryRouter initialEntries={[url]}>{node}</MemoryRouter>
  </QueryClientProvider>,
)

describe('Màn Cửa hàng trưởng', () => {
  it('chỉ áp dụng cho người phản hồi lỗi, không chấm và không xem toàn hệ thống', () => {
    const user = (...permissions: string[]) => ({ permissions }) as Parameters<typeof usesStoreView>[0]
    expect(usesStoreView(user(PERMISSIONS.FINDING.RESPOND))).toBe(true)
    expect(usesStoreView(user(PERMISSIONS.FINDING.RESPOND, PERMISSIONS.INSPECTION.PERFORM))).toBe(false)
    expect(usesStoreView(user(PERMISSIONS.FINDING.RESPOND, PERMISSIONS.INSPECTION.READ_ALL))).toBe(false)
  })

  it('trang chủ chào kèm tên nhà hàng và đếm việc cần xử lý', () => {
    const work = {
      activeFindings: [finding(1, 'OPEN'), finding(2, 'PENDING_VERIFICATION')], totals: { respond: 1, remediate: 0, waiting: 1, done: 0 },
      awaitingReports: [], awaitingTotal: 0, isLoading: false, isError: false, refetch: vi.fn(),
    } as unknown as StoreWork
    show(<QcStoreHome fullName="Đặng Thu Thảo" roleTitle="Cửa hàng trưởng" work={work} inspections={[]} schedule={[]} canRemediate onAction={() => {}} />)
    expect(screen.getAllByText('Ushi Mania').length).toBeGreaterThan(0)
    expect(screen.getByText('Bạn có 1 việc cần xử lý.')).toBeTruthy()
    expect(screen.getByText('Tiêu chí 1')).toBeTruthy()
    expect(screen.queryByText('Tiêu chí 2')).toBeNull()
  })

  it('danh sách lỗi chia 4 nhóm và mở nhóm cần khắc phục khi không còn lỗi cần phản hồi', () => {
    show(<QcFindingList storeView canRespond canRemediate canVerify={false} onAction={() => {}}
      findings={[finding(1, 'REMEDIATING'), finding(2, 'APPEALED'), finding(3, 'CLOSED')]} />)
    expect(screen.getAllByRole('tab').map((tab) => tab.textContent)).toEqual(['Cần phản hồi0', 'Cần khắc phục1', 'Chờ kết quả1', 'Đã xong1'])
    expect(screen.getByText('Tiêu chí 1')).toBeTruthy()
    expect(screen.queryByText('Tiêu chí 3')).toBeNull()
  })

  it('người nghiệm thu thấy lỗi chờ mình trước, lỗi đang ở cửa hàng nằm nhóm riêng', () => {
    show(<QcFindingList canRespond={false} canRemediate={false} canVerify onAction={() => {}}
      findings={[finding(1, 'OPEN'), finding(2, 'PENDING_VERIFICATION')]} />)
    expect(screen.getAllByRole('tab')[0]?.textContent).toBe('Cần nghiệm thu1')
    expect(screen.getByText('Tiêu chí 2')).toBeTruthy()
    expect(screen.queryByText('Tiêu chí 1')).toBeNull()
  })

  it('link thông báo có ?finding= mở thẳng chi tiết lỗi', async () => {
    show(<QcFindingList canRespond={false} canRemediate={false} canVerify onAction={() => {}} findings={[finding(1, 'OPEN')]} />,
      '/qc?tab=findings&finding=1')
    expect(await screen.findByRole('dialog')).toBeTruthy()
  })

  it('biên bản bỏ phiếu chưa chấm xong, đưa phiếu chờ xác nhận lên đầu và giấu tên người chấm', () => {
    show(<StoreReportList awaiting={[report(1, 'AWAITING_ACK')]} loading={false}
      history={[report(2, 'COMPLETED'), report(3, 'ASSIGNED'), report(4, 'IN_PROGRESS'), report(5, 'CANCELLED')]} />)
    const codes = screen.getAllByText(/^PK-\d$/).map((node) => node.textContent)
    expect(codes).toEqual(['PK-1', 'PK-2'])
    expect(screen.getByText('Xác nhận')).toBeTruthy()
    expect(screen.queryByText('Trần Văn Kiểm')).toBeNull()
  })
})
