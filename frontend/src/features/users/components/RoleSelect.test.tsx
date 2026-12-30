import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { RoleSelect } from './RoleSelect'

vi.mock('@/features/roles', () => ({
  useRoles: () => ({ isFetching: false, data: [{ code: 'SYSTEM_ADMIN', name: 'Quản trị hệ thống' }, { code: 'KSVH_LEAD', name: 'Trưởng nhóm KSVH' }] }),
}))

describe('RoleSelect', () => {
  it('mở danh sách rồi bấm Tab hoặc Enter không tự thêm vai trò đầu danh sách', () => {
    const onChange = vi.fn()
    render(<RoleSelect value={['KSVH_LEAD']} onChange={onChange} />)
    const box = screen.getByRole('combobox')
    fireEvent.mouseDown(box)
    fireEvent.keyDown(box, { key: 'Tab', code: 'Tab', keyCode: 9, which: 9 })
    fireEvent.keyDown(box, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13 })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('gõ tìm rồi Enter vẫn chọn được vai trò khớp', () => {
    const onChange = vi.fn()
    render(<RoleSelect value={[]} onChange={onChange} />)
    const box = screen.getByRole('combobox')
    fireEvent.mouseDown(box)
    fireEvent.change(box, { target: { value: 'Trưởng' } })
    fireEvent.keyDown(box, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13 })
    expect(onChange.mock.calls[0]?.[0]).toEqual(['KSVH_LEAD'])
  })
})
