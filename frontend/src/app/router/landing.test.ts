import { describe, expect, it } from 'vitest'
import { AREA_ACCESS, type PermissionHolder } from '@/permissions'
import { getLandingPath } from './landing'

const all = [...new Set([AREA_ACCESS.admin, AREA_ACCESS.qc].flatMap((rule) => Object.values(rule).flat()))]
const user = { roles: [], permissions: all } as unknown as PermissionHolder

describe('getLandingPath', () => {
  it('về trang chủ của khu vực, không về trang đang xem dở', () => {
    expect(getLandingPath(user, null)).toBe('/admin')
    expect(getLandingPath(user, '/admin/users?page=3')).toBe('/admin')
    expect(getLandingPath(user, '/qc/findings')).toBe('/qc')
    expect(getLandingPath(user, '/qc')).toBe('/qc')
  })

  it('liên kết tới một bản ghi thì giữ nguyên', () => {
    expect(getLandingPath(user, '/admin/findings?status=APPEALED&finding=12')).toBe('/admin/findings?status=APPEALED&finding=12')
    expect(getLandingPath(user, '/qc/inspections/45')).toBe('/qc/inspections/45')
  })

  it('chặn chuyển ra ngoài', () => {
    expect(getLandingPath(user, '//evil.com/1')).toBe('/admin')
  })
})
