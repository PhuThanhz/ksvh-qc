import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ViewTabs } from '@/components/layout/ViewTabs'
import {
  FINDING_STATUS_META,
  findingStatusTabs,
  INSPECTION_STATUS_META,
  inspectionTabs,
  PLAN_STAGE_META,
} from '@/features/inspections/constants/status'

describe('inspections/constants/status & ViewTabs', () => {
  it('định nghĩa đầy đủ metadata trạng thái kế hoạch, biên bản và lỗi', () => {
    expect(Object.keys(PLAN_STAGE_META)).toEqual(['DRAFT', 'PENDING_APPROVAL', 'REJECTED', 'APPROVED', 'IN_PROGRESS', 'COMPLETED'])
    expect(Object.keys(INSPECTION_STATUS_META)).toContain('AWAITING_ACK')
    expect(Object.keys(FINDING_STATUS_META)).toContain('APPEAL_MEETING')
  })

  it('findingStatusTabs gắn số lượng chờ thẩm định', () => {
    const tabs = findingStatusTabs(4)
    expect(tabs[0]).toMatchObject({ key: 'ALL', label: 'Tất cả' })
    expect(tabs[1]).toMatchObject({ key: 'PENDING_REVIEW', count: 4 })
  })

  it('inspectionTabs chỉ gắn huy hiệu đỏ cho phiếu trễ hạn', () => {
    const tabs = inspectionTabs({ late: 12, assigned: 27, inProgress: 9, submitted: 0, awaitingAck: 13 })
    expect(tabs.filter((t) => t.count)).toEqual([{ key: 'LATE', label: 'Trễ hạn', count: 12 }])
    expect(tabs.find((t) => t.key === 'ASSIGNED')?.label).toBe('Đã phân công (27)')
    expect(tabs.find((t) => t.key === 'SUBMITTED')?.label).toBe('Đã nộp')
  })

  it('ViewTabs hiển thị bộ đếm và gọi onChange khi chuyển tab', () => {
    const onChange = vi.fn()
    render(<ViewTabs items={findingStatusTabs(3)} activeKey="ALL" onChange={onChange} />)

    expect(screen.getByText('Tất cả')).toBeInTheDocument()
    expect(screen.getByText('Chờ tôi thẩm định')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Đang khiếu nại'))
    expect(onChange).toHaveBeenCalledWith('APPEALED')
  })
})
