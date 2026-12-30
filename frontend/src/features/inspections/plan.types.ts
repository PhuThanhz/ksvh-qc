import type { components } from '@/types/api.generated'
import type { PageResponse } from '@/types/common.types'

type Schemas = components['schemas']

export type PlanView = 'PENDING' | 'RUNNING' | 'LATE' | 'DONE' | 'DRAFT'
export type PlanViewCounts = Schemas['PlanViewCounts']
export interface PlanListParams {
  keyword?: string
  status?: PlanStatus
  view?: PlanView
  /** Một ngày trong tháng cần xem (theo hạn hoàn thành). */
  month?: string
  page?: number
  size?: number
}
export type PlanStatus = Schemas['PlanResponse']['status']
/** Trạng thái hiển thị, máy chủ tính từ các phiếu. */
export type PlanStage = Schemas['PlanResponse']['stage']
export type InspectionStatus = NonNullable<Schemas['PlanAssignmentResponse']['inspectionStatus']>

export type PlanAssignmentRequest = Omit<Schemas['PlanAssignmentRequest'], 'deadline'> & {
  deadline?: string | null
}
export type PlanAssignmentResponse = Omit<Schemas['PlanAssignmentResponse'], 'deadline'> & {
  deadline?: string | null
}
export type PlanResponse = Omit<Schemas['PlanResponse'], 'assignments'> & {
  assignments?: PlanAssignmentResponse[]
}
export type PlanCreateRequest = Schemas['PlanCreateRequest']
export type PlanRejectRequest = Schemas['PlanRejectRequest']

export interface PlanUpdateRequest {
  title: string
  startDate: string
  endDate: string
  notes?: string
  assignments?: PlanAssignmentRequest[]
}

export interface MyScheduleItem {
  assignmentId?: number | null
  planId?: number | null
  planCode?: string | null
  planTitle?: string | null
  planStatus?: PlanStatus | null
  planStartDate?: string | null
  planEndDate?: string | null
  date: string
  exactDate: boolean
  restaurantId: number
  restaurantCode?: string | null
  restaurantName?: string | null
  inspectorId: number
  inspectorName?: string | null
  templateName?: string | null
  topicNames: string[]
  inspectionType: 'PERIODIC' | 'SURPRISE' | 'VERIFICATION'
  inspectionMode?: 'ON_SITE' | 'REMOTE' | null
  inspectionId?: number | null
  inspectionCode?: string | null
  inspectionStatus?: InspectionStatus | null
  complianceScore?: number | null
}

export type PlanPageResponse = PageResponse<PlanResponse>
