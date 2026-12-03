import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { MobileRecordCard } from './MobileRecordCard'

describe('MobileRecordCard', () => {
  it('hiển thị mã, trạng thái, tiêu đề, thông số meta và chặn nổi bọt khi bấm nút thao tác', () => {
    const onCardClick = vi.fn()
    const onEditClick = vi.fn()

    render(
      <MobileRecordCard
        code="KH-2612"
        status="Đã duyệt"
        title="Kế hoạch kiểm tra tháng 12"
        subtitle="Áp dụng toàn hệ thống"
        onClick={onCardClick}
        meta={[
          { label: 'Số cơ sở', value: '12 cơ sở' },
          { label: 'Hạn hoàn thành', value: '31/12/2026' },
        ]}
        actions={
          <button type="button" onClick={onEditClick}>
            Chỉnh sửa
          </button>
        }
      />,
    )

    expect(screen.getByText('KH-2612')).toBeInTheDocument()
    expect(screen.getByText('Đã duyệt')).toBeInTheDocument()
    expect(screen.getByText('Kế hoạch kiểm tra tháng 12')).toBeInTheDocument()
    expect(screen.getByText('12 cơ sở')).toBeInTheDocument()

    fireEvent.click(screen.getByText('Chỉnh sửa'))
    expect(onEditClick).toHaveBeenCalledTimes(1)
    expect(onCardClick).not.toHaveBeenCalled()

    fireEvent.click(screen.getByText('Kế hoạch kiểm tra tháng 12'))
    expect(onCardClick).toHaveBeenCalledTimes(1)
  })
})
