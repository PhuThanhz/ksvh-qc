import { describe, expect, it } from 'vitest'
import { getRouteErrorKind } from './route-error'

const response = (status: number) => ({ status, statusText: '', internal: true, data: null })

describe('getRouteErrorKind', () => {
  it('giữ đúng mã 404, 403; mã khác là sự cố', () => {
    expect(getRouteErrorKind(response(404), true)).toBe(404)
    expect(getRouteErrorKind(response(403), true)).toBe(403)
    expect(getRouteErrorKind(response(502), true)).toBe(500)
  })

  it('không tải được code trang: có mạng thì mời tải lại, mất mạng thì báo mất mạng', () => {
    const chrome = new TypeError('Failed to fetch dynamically imported module: /assets/a.js')
    expect(getRouteErrorKind(chrome, true)).toBe('reload')
    expect(getRouteErrorKind(chrome, false)).toBe('offline')
    expect(getRouteErrorKind(new TypeError('Importing a module script failed.'), true)).toBe('reload')
  })

  it('lỗi code thường là sự cố', () => {
    expect(getRouteErrorKind(new TypeError('x is undefined'), true)).toBe(500)
  })
})
