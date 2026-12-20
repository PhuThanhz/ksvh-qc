import type { components } from '@/types/api.generated'
import type { PageParams } from '@/types/common.types'

export type Employee = components['schemas']['EmployeeResponse']
export type EmployeePayload = components['schemas']['EmployeeRequest']
export type JobTitle = components['schemas']['JobTitleResponse']
export type JobTitlePayload = components['schemas']['JobTitleRequest']

export interface JobTitleListParams extends PageParams {
  keyword?: string
  active?: boolean
}

export interface EmployeeListParams extends PageParams {
  keyword?: string
  orgUnitId?: number
  jobTitleId?: number
  hasAccount?: boolean
  active?: boolean
}
