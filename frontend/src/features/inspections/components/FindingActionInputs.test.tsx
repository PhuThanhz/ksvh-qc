import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { PhotoUploadInput } from './PhotoUploadInput'
import { ReviewerPicker } from './ReviewerPicker'

const candidates = Array.from({ length: 8 }, (_, i) => ({
  id: i + 1, username: `user${i + 1}`, fullName: `Nguyễn Người ${i + 1}`, ksvhRep: i > 0, roles: [i === 0 ? 'OBM' : 'KSVH_LEAD'],
}))

function Picker() {
  const [ids, setIds] = useState<number[]>([])
  return <ReviewerPicker candidates={candidates} loading={false} max={3} value={ids} onChange={setIds} />
}

describe('ReviewerPicker', () => {
  it('chọn được nhiều người và khoá người còn lại khi đã đủ số', () => {
    render(<Picker />)
    const rows = screen.getAllByRole('checkbox')
    expect(rows[0]).toHaveTextContent('Quản lý vận hành (OBM)')
    expect(rows[1]).toHaveTextContent('Trưởng nhóm KSVH')
    rows.slice(0, 3).forEach((row) => fireEvent.click(row))
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(3)
    expect(rows[5]).toBeDisabled()
    fireEvent.click(rows[0]!)
    expect(rows[5]).toBeEnabled()
  })

  it('tìm người không phân biệt dấu', () => {
    render(<Picker />)
    fireEvent.change(screen.getByLabelText('Tìm người thẩm định'), { target: { value: 'nguoi 3' } })
    expect(screen.getAllByRole('checkbox')).toHaveLength(1)
  })
})

describe('PhotoUploadInput', () => {
  it('bỏ đúng một ảnh, bỏ hết thì trả về trống', () => {
    const onChange = vi.fn()
    const { rerender } = render(<PhotoUploadInput value="a/1.jpg, a/2.jpg" onChange={onChange} loading={false} onSelect={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ ảnh 1' }))
    expect(onChange).toHaveBeenLastCalledWith('a/2.jpg')
    rerender(<PhotoUploadInput value="a/2.jpg" onChange={onChange} loading={false} onSelect={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ ảnh 1' }))
    expect(onChange).toHaveBeenLastCalledWith(undefined)
  })
})
