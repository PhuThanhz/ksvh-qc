import { describe, expect, it } from 'vitest'
import { findActiveEntry } from '@/components/layout/active-menu'
import { DOCK_MAX, pickDockEntries } from '@/components/layout/quick-dock.store'

const menu = ['/admin', '/admin/plans', '/admin/inspections', '/admin/criteria', '/admin/criteria-groups', '/admin/users', '/admin/roles'].map(
  (path) => ({ path, label: path }),
)

describe('pickDockEntries', () => {
  it('chưa chọn thì lấy các trang đầu menu, không quá giới hạn', () => {
    expect(pickDockEntries(menu, null)).toEqual(menu.slice(0, DOCK_MAX))
  })

  it('điện thoại hiện ít trang hơn', () => {
    expect(pickDockEntries(menu, null, 4)).toHaveLength(4)
  })

  it('giữ thứ tự người dùng chọn và bỏ trang không còn quyền', () => {
    expect(pickDockEntries(menu, ['/admin/users', '/admin/da-mat-quyen', '/admin/plans']).map((m) => m.path)).toEqual(['/admin/users', '/admin/plans'])
  })
})

describe('findActiveEntry', () => {
  it('không nhầm trang có đường dẫn gần giống, trang con vẫn thuộc mục cha', () => {
    expect(findActiveEntry(menu, '/admin/criteria-groups')?.path).toBe('/admin/criteria-groups')
    expect(findActiveEntry(menu, '/admin/plans/12')?.path).toBe('/admin/plans')
  })

  it('trang ngoài menu không làm sáng Tổng quan', () => {
    expect(findActiveEntry(menu, '/admin/profile')).toBeUndefined()
  })
})
