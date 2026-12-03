import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ViewTabs } from '@/components/layout/ViewTabs'
import {
  FINDING_STATUS_META,
  findingStatusTabs,
  INSPECTION_STATUS_META,
  INSPECTION_STATUS_TABS,
  PLAN_STATUS_META,
} from '@/features/inspections/constants/status'

describe('inspections/constants/status & ViewTabs', () => {
  it('định nghĩa đầy đủ metadata trạng thái kế hoạch, biên bản và lỗi', () => {
    expect(Object.keys(PLAN_STATUS_META)).toEqual(['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'])
    expect(Object.keys(INSPECTION_STATUS_META)).toContain('AWAITING_ACK')
    expect(Object.keys(FINDING_STATUS_META)).toContain('APPEAL_MEETING')
  })

  it('findingStatusTabs gắn số lượng chờ thẩm định và chấm màu cho từng trạng thái', () => {
    const tabs = findingStatusTabs(4)
    expect(tabs[0]).toMatchObject({ key: 'ALL', label: 'Tất cả' })
    expect(tabs[1]).toMatchObject({ key: 'PENDING_REVIEW', count: 4, color: '#f59e0b' })
    expect(tabs.slice(1).every((t) => Boolean(t.color))).toBe(true)
    expect(INSPECTION_STATUS_TABS.slice(1).every((t) => Boolean(t.color))).toBe(true)
  })

  it('ViewTabs hiển thị chấm màu, bộ đếm và gọi onChange khi chuyển tab', () => {
    const onChange = vi.fn()
    render(<ViewTabs items={findingStatusTabs(3)} activeKey="ALL" onChange={onChange} />)

    expect(screen.getByText('Tất cả')).toBeInTheDocument()
    expect(screen.getByText('Chờ tôi thẩm định')).toBeInTheDocument()
    expect(screen.getByText('3')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Đang khiếu nại'))
    expect(onChange).toHaveBeenCalledWith('APPEALED')
  })
})
