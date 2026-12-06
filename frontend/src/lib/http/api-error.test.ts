import { AxiosError, AxiosHeaders } from 'axios'
import { describe, expect, it, vi } from 'vitest'
import { ApiError, applyFieldErrors, getErrorMessage, toApiError } from '@/lib/http'

function makeAxiosError(status?: number, data?: Record<string, unknown>, code?: string) {
  const config = { headers: new AxiosHeaders() }
  return new AxiosError(
    'Request failed',
    code,
    config,
    {},
    status
      ? {
          status,
          statusText: 'ERR',
          headers: {},
          config,
          data,
        }
      : undefined,
  )
}

describe('lib/http api-error', () => {
  it('phân loại đúng lỗi mạng và lỗi timeout', () => {
    const netErr = toApiError(makeAxiosError(undefined, undefined, 'ERR_NETWORK'))
    expect(netErr.kind).toBe('network')
    expect(netErr.message).toContain('Không kết nối được máy chủ')

    const timeoutErr = toApiError(makeAxiosError(undefined, undefined, 'ECONNABORTED'))
    expect(timeoutErr.kind).toBe('timeout')
    expect(timeoutErr.message).toContain('phản hồi quá lâu')
  })

  it('chuẩn hoá đúng lỗi HTTP và ưu tiên detail từ server', () => {
    const serverErr = toApiError(
      makeAxiosError(400, {
        status: 400,
        code: 'VALIDATION_FAILED',
        detail: 'Dữ liệu đầu vào không hợp lệ',
        errors: { code: 'Mã đã tồn tại', name: 'Không được để trống' },
        traceId: 'trace-123',
      }),
    )
    expect(serverErr).toBeInstanceOf(ApiError)
    expect(serverErr.status).toBe(400)
    expect(serverErr.isClientError).toBe(true)
    expect(serverErr.isUnauthorized).toBe(false)
    expect(serverErr.traceId).toBe('trace-123')
    expect(getErrorMessage(serverErr)).toBe('Dữ liệu đầu vào không hợp lệ')

    const unauth = toApiError(makeAxiosError(401, {}))
    expect(unauth.isUnauthorized).toBe(true)
    expect(unauth.message).toBe('Bạn cần đăng nhập để tiếp tục')
  })

  it('applyFieldErrors đổ lỗi theo trường vào react-hook-form', () => {
    const setError = vi.fn()
    const err = new ApiError('http', 'Lỗi', {
      status: 400,
      errors: { code: 'Mã bị trùng', periodMonths: 'Kỳ đếm không hợp lệ' },
    })

    const applied = applyFieldErrors<{ code: string; periodMonths: number }>(err, setError)
    expect(applied).toBe(true)
    expect(setError).toHaveBeenCalledWith('code', { type: 'server', message: 'Mã bị trùng' })
    expect(setError).toHaveBeenCalledWith('periodMonths', { type: 'server', message: 'Kỳ đếm không hợp lệ' })

    const noFields = applyFieldErrors(new Error('Generic'), vi.fn())
    expect(noFields).toBe(false)
  })
})
