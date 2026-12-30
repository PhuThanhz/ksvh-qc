import type { components } from '@/types/api.generated'
import type { PageResponse } from '@/types/common.types'
import { FINDING_STATUS_META } from './constants/status'

type Schemas = components['schemas']

export type FindingStatus = Schemas['FindingResponse']['status']
export const FINDING_STATUS_TAG = FINDING_STATUS_META

export type AppealConclusion = 'UPHELD' | 'DISMISSED'
export type AppealVerdict = 'PENDING' | 'FINDING_VALID' | 'FINDING_INVALID'

export type CandidateReviewerResponse = Schemas['CandidateReviewerResponse']
export type AppealReviewRequest = Schemas['AppealReviewRequest']
export type AppealReviewersAddRequest = Schemas['AppealReviewersAddRequest']
export type AppealReviewResponse = Schemas['AppealReviewResponse']

export type FindingEventAction = Schemas['FindingEventResponse']['action']
export type FindingEventResponse = Schemas['FindingEventResponse']

export type FindingResponse = Schemas['FindingResponse'] & {
  events?: FindingEventResponse[]
  appealReviews?: AppealReviewResponse[]
  inspectorName?: string | null
  storeManagerName?: string | null
  obmName?: string | null
}

export type FindingVerifyRequest = Schemas['FindingVerifyRequest']
export type FindingSubmitRemediationRequest = Schemas['FindingSubmitRemediationRequest']
export type FindingConcludeAppealRequest = Schemas['FindingConcludeAppealRequest']
export type FindingAppealRequest = Schemas['FindingAppealRequest']

// Lấy từ kiểu sinh tự động để không lệch với backend (trước đây viết tay nên gửi/nhận sai trường).
export type BatchActionResultResponse = Schemas['BatchActionResultResponse']
export type BatchFindingConfirmRequest = Schemas['BatchFindingConfirmRequest']
export type BatchFindingVerifyRequest = Schemas['BatchFindingVerifyRequest']

export interface FindingFilter {
  page?: number
  size?: number
  inspectionId?: number
  restaurantId?: number
  status?: FindingStatus
  riskLevelCode?: string
  overdueOnly?: boolean
  keyword?: string
}

export type FindingPageResponse = PageResponse<FindingResponse>
