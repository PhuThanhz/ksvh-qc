import { useMemo } from 'react'
import { useEmployees } from '@/features/employees/hooks/useEmployees'
import type { PlanAssignmentRequest } from '@/features/inspections/inspection.types'
import { useUsers } from '@/features/users/hooks/useUsers'
import { ROLES } from '@/permissions'

/** Một chuyên viên trong ô chọn của bảng phân công, kèm khối lượng việc để cân nhắc khi giao. */
export interface PlanInspectorOption {
  value: number
  /** Họ tên (dùng để tìm và hiển thị sau khi chọn). */
  label: string
  /** MSNV, không có hồ sơ nhân viên thì dùng tên đăng nhập. */
  code: string
  /** Số nhà hàng đang giao trong kế hoạch này. */
  load: number
  /** Số lịch đã có ở kế hoạch khác trong kỳ. */
  others: number
  /** Số ngày bị trùng lịch trong kỳ. */
  clash: number
}

/** Bỏ phần chức danh trong ngoặc: "Lê Hoàng Bảo (Chuyên viên …)" → "Lê Hoàng Bảo". */
const cleanName = (name: string) => name.replace(/\s*\(.*\)\s*$/, '').trim()

/** Danh sách chuyên viên KSVH cho ô chọn người trên từng dòng phân công và ô "Giao cho…" khi tick nhiều dòng. */
export function usePlanInspectorOptions(
  assignments: readonly PlanAssignmentRequest[],
  otherLoad: ReadonlyMap<number, number>,
  conflictDays: ReadonlyMap<number, number>,
) {
  const inspectors = useUsers({ page: 0, size: 200, active: true, role: ROLES.KSVH_INSPECTOR })
  const employees = useEmployees({ page: 0, size: 500, active: true })

  const options = useMemo<PlanInspectorOption[]>(() => {
    const employeeByUser = new Map<number, { code: string; name: string }>()
    for (const e of employees.data?.items ?? []) if (e.userId != null) employeeByUser.set(e.userId, { code: e.employeeCode, name: e.fullName })
    const load = new Map<number, number>()
    for (const a of assignments) if (a.inspectorId) load.set(a.inspectorId, (load.get(a.inspectorId) ?? 0) + 1)
    return (inspectors.data?.items ?? []).map((u) => {
      const emp = employeeByUser.get(u.id)
      return {
        value: u.id,
        label: emp?.name ?? cleanName(u.fullName),
        code: emp?.code ?? u.username,
        load: load.get(u.id) ?? 0,
        others: otherLoad.get(u.id) ?? 0,
        clash: conflictDays.get(u.id) ?? 0,
      }
    })
  }, [inspectors.data, employees.data, assignments, otherLoad, conflictDays])

  return { options, loading: inspectors.isLoading }
}
