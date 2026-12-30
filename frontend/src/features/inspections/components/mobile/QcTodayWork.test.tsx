import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import { QcTodayWork } from './QcTodayWork'
import type { InspectionResponse } from '@/features/inspections/inspection.types'

vi.mock('./QcInspectionCard', () => ({ QcInspectionCard: () => null }))

const task = (id: number, status: string, acceptedAt: string | null) =>
  ({ id, status, acceptedAt, topicNames: [], inspectionType: 'PERIODIC', inspectionMode: 'ON_SITE' }) as unknown as InspectionResponse

function renderHome(tasks: InspectionResponse[] | undefined, submissions: InspectionResponse[] = []) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <QcTodayWork fullName="Trần Văn Kiểm (QC)" roleTitle="Chuyên viên KSVH" tasks={tasks} submissions={submissions}
          tasksError={false} submissionsError={false} onRetryTasks={() => {}} onRetrySubmissions={() => {}} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

describe('Lời chào trên trang chủ Chuyên viên', () => {
  it('chào theo tên và nói số việc cần làm', () => {
    renderHome([task(1, 'ASSIGNED', null), task(2, 'IN_PROGRESS', '2026-12-20T01:00:00Z')])
    expect(screen.getByText(/^Chào buổi/)).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Trần Văn Kiểm' })).toBeTruthy()
    expect(screen.getByText('Bạn có 1 phiếu chờ nhận và 1 phiếu đang làm.')).toBeTruthy()
  })

  it('không báo hết việc khi danh sách chưa tải xong', () => {
    renderHome(undefined)
    expect(screen.queryByText(/chưa có việc mới/)).toBeNull()
  })

  it('cảm ơn khi đã nộp hết', () => {
    renderHome([], [task(3, 'SUBMITTED', null)])
    expect(screen.getByText('Bạn đã nộp 1 phiếu hôm nay. Cảm ơn bạn!')).toBeTruthy()
  })
})
