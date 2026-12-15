import { fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { VerificationCandidateSelector } from './VerificationCandidateSelector'

const CANDIDATES = [1, 2].map((id) => ({
  id,
  criterionCode: `TC-0${id}`,
  criterionName: `Tiêu chí ${id}`,
  riskLevelCode: 'M2',
  deadlineDate: '2026-12-31',
}))

vi.mock('@/features/inspections/hooks/useVerificationAndSurprise', () => ({
  useVerificationCandidates: () => ({ data: CANDIDATES, isLoading: false }),
}))

function Harness({ onChange }: { onChange: (ids: number[]) => void }) {
  const [value, setValue] = useState<number[]>()
  return (
    <VerificationCandidateSelector
      restaurantId={1}
      value={value}
      onChange={(ids) => {
        onChange(ids)
        setValue(ids)
      }}
    />
  )
}

describe('VerificationCandidateSelector', () => {
  it('tự chọn tất cả khi mở; bỏ chọn tất cả thì giữ rỗng, không tự chọn lại', () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    expect(onChange).toHaveBeenLastCalledWith([1, 2])
    expect(screen.getByText('Đã chọn 2/2 lỗi')).toBeTruthy()

    fireEvent.click(screen.getByText('Bỏ chọn tất cả'))

    expect(onChange).toHaveBeenLastCalledWith([])
    expect(screen.getByText('Đã chọn 0/2 lỗi')).toBeTruthy()
  })
})
