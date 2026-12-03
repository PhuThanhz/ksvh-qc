import { describe, expect, it } from 'vitest'
import {
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
  PERMISSIONS,
  satisfies,
  type PermissionHolder,
} from '@/permissions'

const inspector: PermissionHolder = {
  permissions: [PERMISSIONS.INSPECTION.READ_OWN, PERMISSIONS.INSPECTION.PERFORM],
}

describe('permission.service', () => {
  it('kiểm tra quyền đơn lẻ chính xác', () => {
    expect(hasPermission(inspector, PERMISSIONS.INSPECTION.PERFORM)).toBe(true)
    expect(hasPermission(inspector, PERMISSIONS.PLAN.APPROVE)).toBe(false)
    expect(hasPermission(null, PERMISSIONS.INSPECTION.PERFORM)).toBe(false)
    expect(hasPermission(undefined, PERMISSIONS.INSPECTION.PERFORM)).toBe(false)
  })

  it('kiểm tra hasAnyPermission và hasAllPermissions', () => {
    expect(hasAnyPermission(inspector, [PERMISSIONS.PLAN.APPROVE, PERMISSIONS.INSPECTION.PERFORM])).toBe(true)
    expect(hasAnyPermission(inspector, [PERMISSIONS.PLAN.APPROVE, PERMISSIONS.ROLE.MANAGE])).toBe(false)
    expect(hasAllPermissions(inspector, [PERMISSIONS.INSPECTION.READ_OWN, PERMISSIONS.INSPECTION.PERFORM])).toBe(true)
    expect(hasAllPermissions(inspector, [PERMISSIONS.INSPECTION.PERFORM, PERMISSIONS.PLAN.APPROVE])).toBe(false)
  })

  it('satisfies hỗ trợ rule undefined, string, anyOf và allOf', () => {
    expect(satisfies(inspector, undefined)).toBe(true)
    expect(satisfies(null, undefined)).toBe(false)
    expect(satisfies(inspector, PERMISSIONS.INSPECTION.PERFORM)).toBe(true)
    expect(satisfies(inspector, { anyOf: [PERMISSIONS.PLAN.APPROVE, PERMISSIONS.INSPECTION.READ_OWN] })).toBe(true)
    expect(satisfies(inspector, { allOf: [PERMISSIONS.INSPECTION.READ_OWN, PERMISSIONS.INSPECTION.PERFORM] })).toBe(true)
    expect(satisfies(inspector, { allOf: [PERMISSIONS.INSPECTION.READ_OWN, PERMISSIONS.USER.MANAGE] })).toBe(false)
  })
})
