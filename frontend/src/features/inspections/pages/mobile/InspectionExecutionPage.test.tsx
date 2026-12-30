import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { Link, MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { GeoFix, GeoStatus } from '@/hooks/useGeolocation'
import { InspectionExecutionPage } from './InspectionExecutionPage'

const { retryInspection, retryItems, measureGps, acceptInspection, checkIn, confirm, submitResult } = vi.hoisted(() => ({
  retryInspection: vi.fn(), retryItems: vi.fn(), measureGps: vi.fn<() => GeoFix | null>(),
  acceptInspection: vi.fn(), checkIn: vi.fn(), confirm: vi.fn(), submitResult: vi.fn(),
}))

vi.mock('@/features/auth', () => ({ useSession: () => ({ user: { id: 1, permissions: ['inspection:perform'] } }) }))
vi.mock('@/components/feedback/mobileFeedback', () => ({
  mobileToast: { success: vi.fn(), info: vi.fn(), fail: vi.fn() },
  confirmMobile: confirm,
}))
vi.mock('@/features/inspections/components/mobile/CheckinTileMap', () => ({ CheckinTileMap: () => null }))

vi.mock('@/hooks/useGeolocation', () => ({
  useGeolocation: () => {
    const [fix, setFix] = useState<GeoFix | null>(null)
    const [status, setStatus] = useState<GeoStatus>('idle')
    return {
      fix, status,
      locate: () => {
        const next = measureGps()
        setFix(next)
        setStatus(next ? 'ready' : 'unavailable')
      },
    }
  },
}))

vi.mock('@/features/inspections/hooks/useInspectionData', () => ({
  useInspection: (id: number) => ({
    data: id === 45 ? undefined : {
      id,
      code: `QC-${id}`,
      status: id >= 47 ? 'ASSIGNED' : 'IN_PROGRESS',
      inspectorId: id === 43 ? 2 : 1,
      acceptedAt: id >= 48 ? '2026-12-19T01:00:00Z' : null,
      inspectionMode: id === 49 ? 'REMOTE' : 'ON_SITE',
      restaurantLat: 10.77,
      restaurantLng: 106.69,
      restaurantCheckinRadiusM: 100,
    },
    refetch: retryInspection,
  }),
  useInspectionItems: (id: number) => ({
    data: id === 44 ? undefined : [
      { criterionId: 101, criterionName: 'Vệ sinh', result: 'UNRATED' },
      { criterionId: 102, criterionName: 'Trang thiết bị', result: 'UNRATED' },
    ],
    refetch: retryItems,
  }),
  useAcceptInspection: () => ({ mutateAsync: acceptInspection }),
  useInspectionCheckin: () => ({ mutateAsync: checkIn }),
  useInspectionMutations: () => ({ submit: { mutateAsync: submitResult }, acknowledge: { isPending: false } }),
  usePriorFindings: () => ({}),
}))

function openInspection(id: number) {
  render(
    <MemoryRouter initialEntries={[`/qc/execute/${id}`]}>
      <Link to="/qc/execute/46">Mở phiếu 46</Link>
      <Routes>
        <Route path="/qc/execute/:id" element={<InspectionExecutionPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('InspectionExecutionPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.resetAllMocks()
    checkIn.mockResolvedValue({ locationStatus: 'VERIFIED' })
  })

  it('chỉ hiện kết quả từ máy chủ và ẩn nút chấm khi xem phiếu của người khác', () => {
    localStorage.setItem('qc_draft_ins_43', JSON.stringify({ 101: { result: 'NA', comment: 'Nháp trên máy' } }))
    openInspection(43)

    expect(screen.getByText('Vệ sinh')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Chấm Đạt|Gửi kết quả/ })).not.toBeInTheDocument()
  })

  it('đọc đúng bản nháp khi chuyển giữa hai phiếu có cùng tiêu chí', async () => {
    localStorage.setItem('qc_draft_ins_42', JSON.stringify({ 101: { result: 'NA', comment: 'Nháp phiếu 42' } }))
    localStorage.setItem('qc_draft_ins_46', JSON.stringify({ 101: { result: 'NA', comment: 'Nháp phiếu 46' } }))
    await act(async () => openInspection(42))

    expect(screen.getByRole('textbox')).toHaveValue('Nháp phiếu 42')
    expect(screen.getByRole('button', { name: /^Chấm Đạt .* trong phiếu$/ })).toBeInTheDocument()
    await act(async () => fireEvent.click(screen.getByRole('link', { name: 'Mở phiếu 46' })))

    expect(screen.getByRole('textbox')).toHaveValue('Nháp phiếu 46')
  })

  it('lọc riêng các tiêu chí đã chấm nhưng còn thiếu bằng chứng hoặc lý do', async () => {
    localStorage.setItem('qc_draft_ins_42', JSON.stringify({ 101: { result: 'FAIL' } }))
    await act(async () => openInspection(42))

    fireEvent.click(screen.getByRole('tab', { name: /Thiếu/ }))
    expect(screen.getByText('Vệ sinh')).toBeInTheDocument()
    expect(screen.queryByText('Trang thiết bị')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: /Chưa chấm/ }))
    expect(screen.getByText('Trang thiết bị')).toBeInTheDocument()
    expect(screen.queryByText('Vệ sinh')).not.toBeInTheDocument()
  })

  it('bấm Gửi khi còn thiếu thì mở lại nhóm đang gập', async () => {
    await act(async () => openInspection(42))
    fireEvent.click(screen.getByRole('button', { name: /^Khác/ }))
    expect(screen.queryByText('Vệ sinh')).not.toBeInTheDocument()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Gửi kết quả' })))
    expect(screen.getByText('Vệ sinh')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Chưa chấm tiêu chí này')
    expect(submitResult).not.toHaveBeenCalled()
  })

  it.each([
    [44, 'Không tải được tiêu chí kiểm tra', retryItems],
    [45, 'Không tải được phiếu kiểm tra', retryInspection],
  ] as const)('cho phép tải lại dữ liệu lỗi của phiếu %s', (id, title, retry) => {
    openInspection(id)

    expect(screen.getByText(title)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Gửi kết quả' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))
    expect(retry).toHaveBeenCalledOnce()
  })

  it('nhận phiếu được giao mà không đo GPS hoặc bắt đầu chấm', async () => {
    await act(async () => openInspection(47))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Nhận việc' })))

    expect(acceptInspection).toHaveBeenCalledWith(47)
    expect(measureGps).not.toHaveBeenCalled()
    expect(checkIn).not.toHaveBeenCalled()
  })

  it('báo ngoài bán kính, cho đo lại và chỉ gửi toạ độ lần đo cuối', async () => {
    measureGps
      .mockReturnValueOnce({ lat: 10.78, lng: 106.69, accuracy: 10, timestamp: Date.now() })
      .mockReturnValueOnce({ lat: 10.77, lng: 106.69, accuracy: 10, timestamp: Date.now() })
    await act(async () => openInspection(48))

    expect(measureGps).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Lấy vị trí của tôi' }))
    expect(screen.getByText('Ngoài bán kính nhà hàng')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Đo lại' }))
    expect(screen.getByText('Bạn đang ở nhà hàng')).toBeInTheDocument()
    expect(checkIn).not.toHaveBeenCalled()

    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu kiểm tra' })))
    expect(checkIn).toHaveBeenCalledWith({ id: 48, body: { latitude: 10.77, longitude: 106.69 } })
  })

  it('yêu cầu xác nhận khi không lấy được GPS', async () => {
    measureGps.mockReturnValue(null)
    confirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    await act(async () => openInspection(48))

    fireEvent.click(screen.getByRole('button', { name: 'Lấy vị trí của tôi' }))
    expect(screen.getByRole('button', { name: 'Thử lại' })).toBeInTheDocument()
    const start = screen.getByRole('button', { name: 'Bắt đầu khi chưa xác minh' })
    await act(async () => fireEvent.click(start))
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ confirmText: 'Vẫn bắt đầu' }))
    expect(checkIn).not.toHaveBeenCalled()

    await act(async () => fireEvent.click(start))
    expect(checkIn).toHaveBeenCalledWith({ id: 48, body: {} })
  })

  it('đo lại trước khi gửi nếu vị trí đã cũ lúc bấm bắt đầu', async () => {
    const fresh = { lat: 10.77, lng: 106.69, accuracy: 10, timestamp: Date.now() }
    measureGps.mockReturnValueOnce({ ...fresh, timestamp: fresh.timestamp - 180_000 }).mockReturnValueOnce(fresh)
    await act(async () => openInspection(48))

    fireEvent.click(screen.getByRole('button', { name: 'Lấy vị trí của tôi' }))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu kiểm tra' })))
    expect(measureGps).toHaveBeenCalledTimes(2)
    expect(checkIn).not.toHaveBeenCalled()
  })

  it('hỏi lại trước khi gửi vì kết quả gửi rồi không sửa được', async () => {
    localStorage.setItem('qc_draft_ins_42', JSON.stringify({ 101: { result: 'PASS' }, 102: { result: 'NA', comment: 'Thiết bị cũ' } }))
    confirm.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
    submitResult.mockResolvedValue({})
    await act(async () => openInspection(42))

    const send = screen.getByRole('button', { name: 'Gửi kết quả' })
    await act(async () => fireEvent.click(send))
    expect(confirm).toHaveBeenCalledWith(expect.objectContaining({ content: expect.stringContaining('1 Đạt · 0 Không đạt · 1 N/A') }))
    expect(submitResult).not.toHaveBeenCalled()
    await act(async () => fireEvent.click(send))
    expect(submitResult).toHaveBeenCalledOnce()
  })

  it('bắt đầu phiếu từ xa mà không hỏi GPS', async () => {
    await act(async () => openInspection(49))
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu kiểm tra' })))

    expect(measureGps).not.toHaveBeenCalled()
    expect(checkIn).toHaveBeenCalledWith({ id: 49, body: {} })
  })
})
