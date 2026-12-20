import type { TelegramGroupStatusResponse } from '@/types/api.generated'

export type TelegramGroupPurpose = TelegramGroupStatusResponse['purpose']

/** Phân loại sự kiện thông báo trong ứng dụng KSVH. */
export type NotificationType =
  | 'PLAN_SUBMITTED'
  | 'PLAN_APPROVED'
  | 'PLAN_REJECTED'
  | 'INSPECTION_ASSIGNED'
  | 'DAILY_SCHEDULE_REMINDER'
  | 'INSPECTION_SUBMITTED'
  | 'FINDING_APPEALED'
  | 'APPEAL_MEETING_REQUIRED'
  | 'FINDING_APPEAL_CONCLUDED'
  | 'REMEDIATION_SUBMITTED'
  | 'FINDING_VERIFIED'
  | 'FINDING_M4_ALERT'
  | 'FINDING_OVERDUE'
  | 'FINDING_RESPONSE_REMINDER'
  | 'FINDING_REMINDER_DUE'

export interface NotificationResponse {
  id: number
  type: NotificationType
  title: string
  body: string
  link?: string | null
  readAt?: string | null
  read: boolean
  createdAt: string
}

export interface UnreadCountResponse {
  unreadCount: number
}

export type {
  NotificationPreferenceRequest,
  NotificationPreferenceResponse,
  PushConfigResponse,
  PushSubscriptionRequest,
  PushTestResponse,
  TelegramGroupStatusResponse,
  TelegramLinkResponse,
  TelegramStatusResponse,
} from '@/types/api.generated'
