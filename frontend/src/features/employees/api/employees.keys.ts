import type { EmployeeListParams, JobTitleListParams } from '@/features/employees/employees.types'
import type { Id } from '@/types/common.types'

/** Query key của module employees. Sau khi ghi: invalidateQueries({ queryKey: employeeKeys.all }). */
export const employeeKeys = {
  all: ['employees'] as const,
  list: (params: EmployeeListParams) => [...employeeKeys.all, 'list', params] as const,
}

/** Query key của danh mục chức danh. */
export const jobTitleKeys = {
  all: ['job-titles'] as const,
  list: (params: JobTitleListParams) => [...jobTitleKeys.all, 'list', params] as const,
  detail: (id: Id) => [...jobTitleKeys.all, 'detail', id] as const,
}
