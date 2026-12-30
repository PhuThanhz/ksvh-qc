import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { App } from 'antd'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { FindingActionModal, type FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type { FindingResponse } from '@/features/inspections/inspection.types'

const verify = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const remediate = vi.hoisted(() => vi.fn().mockResolvedValue({}))
vi.mock('@/features/inspections/hooks/useInspectionData', () => ({
  useFindingMutations: () => {
    const idle = { isPending: false, mutateAsync: vi.fn() }
    return {
      confirm: idle, appeal: idle, submitReview: idle, concludeAppeal: idle, submitRemediation: { isPending: false, mutateAsync: remediate },
      verify: { isPending: false, mutateAsync: verify },
    }
  },
}))

const show = (action: FindingActionType, status: string, patch: Partial<FindingResponse> = {}) => {
  const finding = { id: 7, status, criterionName: 'Sàn bếp khô', restaurantName: 'Ushi Mania', remediationDays: 7, verificationComment: 'Sàn vẫn ẩm', ...patch }
  render(<App><FindingActionModal open action={action} finding={finding as FindingResponse} onClose={() => {}} /></App>)
}

describe('FindingActionModal', () => {
  beforeEach(() => verify.mockClear())

  it('lỗi quay lại sau nghiệm thu chưa đạt: hiện lý do cho Cửa hàng trưởng', () => {
    show('CONFIRM', 'OPEN')
    expect(screen.getByText('Khắc phục chưa đạt:').parentElement).toHaveTextContent('Sàn vẫn ẩm')
  })

  it('nghiệm thu chưa đạt bắt buộc nhập lý do', async () => {
    show('VERIFY', 'PENDING_VERIFICATION')
    expect(screen.queryByText('Khắc phục chưa đạt:')).toBeNull()
    fireEvent.click(screen.getByRole('radio', { name: /Chưa đạt/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }))
    expect(await screen.findByText('Nhập lý do chưa đạt')).toBeTruthy()
    expect(verify).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Lý do chưa đạt'), { target: { value: 'Sàn vẫn ẩm' } })
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }))
    await waitFor(() => expect(verify).toHaveBeenCalledWith({ id: 7, body: { passed: false, comment: 'Sàn vẫn ẩm' } }))
  })

  it('chỉ lỗi rủi ro cao mới bắt buộc nguyên nhân và cách phòng tái diễn', async () => {
    show('SUBMIT_REMEDIATION', 'CONFIRMED', { rootCauseRequired: true })
    fireEvent.click(screen.getByRole('button', { name: 'Gửi nghiệm thu' }))
    expect(await screen.findByText('Vui lòng nhập nguyên nhân')).toBeTruthy()
    expect(screen.getByText('Vui lòng nhập cách phòng tái diễn')).toBeTruthy()
    expect(remediate).not.toHaveBeenCalled()
  })

  it('lỗi rủi ro thấp không có hai ô này', () => {
    show('SUBMIT_REMEDIATION', 'CONFIRMED', { rootCauseRequired: false })
    expect(screen.queryByLabelText('Nguyên nhân')).toBeNull()
    expect(screen.queryByLabelText('Cách phòng tái diễn')).toBeNull()
  })

  it('phải chọn kết quả; đạt thì không bắt buộc nhận xét', async () => {
    show('VERIFY', 'PENDING_VERIFICATION', { evidenceUrls: 'a.jpg', remediationEvidenceUrls: 'b.jpg', remediationNote: 'Đã lau khô' })
    expect(screen.getByAltText('Lúc phát hiện, ảnh 1')).toBeTruthy()
    expect(screen.getByAltText('Sau khắc phục, ảnh 1')).toBeTruthy()
    expect(screen.getByText('Đã lau khô')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }))
    expect(await screen.findByText('Chọn Đạt hoặc Chưa đạt')).toBeTruthy()
    expect(verify).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('radio', { name: 'Đạt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Lưu kết quả' }))
    await waitFor(() => expect(verify).toHaveBeenCalled())
  })
})
