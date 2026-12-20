import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { employeesApi } from '@/features/employees/api/employees.api'
import { employeeKeys } from '@/features/employees/api/employees.keys'
import type { Employee } from '@/features/employees/employees.types'
import type { Id } from '@/types/common.types'

/** Dùng ở form tạo tài khoản: gắn tài khoản vừa tạo vào hồ sơ. */
export function useEmployeeAccount() {
  const qc = useQueryClient()

  const linkAccount = useCallback(
    async (e: Employee, userId: Id) => {
      await employeesApi.update(e.id, {
        employeeCode: e.employeeCode,
        fullName: e.fullName,
        jobTitleId: e.jobTitleId ?? undefined,
        orgUnitId: e.orgUnitId ?? undefined,
        phone: e.phone ?? undefined,
        email: e.email ?? undefined,
        userId,
        active: e.active,
      })
      await qc.invalidateQueries({ queryKey: employeeKeys.all })
    },
    [qc],
  )

  return { linkAccount }
}
