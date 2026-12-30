import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useInspectionDraft } from './useInspectionDraft'

vi.mock('@/features/media', () => ({
  OFFLINE_KEY_PREFIX: 'offline:',
  toOfflineKey: (id: string) => `offline:${id}`,
  useOfflineSync: () => ({
    isOnline: true,
    pendingCount: 0,
    isSyncing: false,
    syncError: null,
    syncPending: () => Promise.resolve(),
  }),
}))

describe('useInspectionDraft', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('khôi phục bản nháp từ localStorage và lưu debounced khi đang chấm', () => {
    localStorage.setItem('qc_draft_ins_42', JSON.stringify({ 101: { result: 'FAIL', comment: 'Tủ bẩn' } }))

    const { result, unmount } = renderHook(() => useInspectionDraft(42, 'IN_PROGRESS'))

    const restored = result.current.getRating({
      criterionId: 101,
      result: 'UNRATED',
      comment: undefined,
      evidenceUrls: undefined,
    })
    expect(restored.result).toBe('FAIL')
    expect(restored.comment).toBe('Tủ bẩn')

    act(() => {
      result.current.setCriterionResult(102, 'PASS')
      result.current.setCriterionComment(102, 'Đạt chuẩn')
    })

    act(() => {
      vi.advanceTimersByTime(400)
    })

    const saved = JSON.parse(localStorage.getItem('qc_draft_ins_42') ?? '{}') as Record<string, unknown>
    expect(saved['102']).toMatchObject({ result: 'PASS', comment: 'Đạt chuẩn' })

    unmount()
  })

  it('xoá bản nháp khi phiếu đã nộp hoặc gọi clearDraft', () => {
    localStorage.setItem('qc_draft_ins_99', JSON.stringify({ 1: { result: 'PASS' } }))

    const { result, rerender } = renderHook(
      ({ status }: { status: string }) => useInspectionDraft(99, status),
      { initialProps: { status: 'IN_PROGRESS' } },
    )

    act(() => {
      result.current.clearDraft()
    })
    expect(localStorage.getItem('qc_draft_ins_99')).toBeNull()

    localStorage.setItem('qc_draft_ins_99', JSON.stringify({ 1: { result: 'PASS' } }))
    rerender({ status: 'SUBMITTED' })
    expect(localStorage.getItem('qc_draft_ins_99')).toBeNull()
  })

  it('không ghi lại bản nháp sau khi nộp và rời màn chấm trước khi trạng thái tải lại', () => {
    const { result, unmount } = renderHook(() => useInspectionDraft(42, 'IN_PROGRESS'))
    act(() => result.current.setCriterionResult(101, 'PASS'))
    act(() => result.current.clearDraft())

    act(() => vi.advanceTimersByTime(400))
    window.dispatchEvent(new Event('pagehide'))
    unmount()

    expect(localStorage.getItem('qc_draft_ins_42')).toBeNull()
    expect(localStorage.getItem('qc_draft_ins_42_ts')).toBeNull()
  })

  it('không ghi lại nháp khi unmount ngay sau clearDraft (nộp xong rồi chuyển trang)', () => {
    const { result, unmount } = renderHook(() => useInspectionDraft(7, 'IN_PROGRESS'))
    act(() => {
      result.current.setCriterionResult(1, 'FAIL')
    })
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(localStorage.getItem('qc_draft_ins_7')).not.toBeNull()

    // Trang nộp thành công: clearDraft() rồi navigate('/qc') – status trong hook vẫn là IN_PROGRESS
    act(() => {
      result.current.clearDraft()
    })
    unmount()

    expect(localStorage.getItem('qc_draft_ins_7')).toBeNull()
    expect(localStorage.getItem('qc_draft_ins_7_ts')).toBeNull()
  })
})
