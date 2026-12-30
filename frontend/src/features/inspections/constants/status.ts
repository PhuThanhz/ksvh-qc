import type { ViewTabItem } from '@/components/layout/ViewTabs'
import type { BadgeTone } from '@/components/data-display/StatusBadge'
import type { FindingEventAction, FindingStatus } from '../finding.types'
import type { InspectionCounts, ItemResult } from '../inspection.types'
import type { InspectionStatus, PlanStage, PlanViewCounts } from '../plan.types'

export interface StatusMeta {
  label: string
  tone: BadgeTone
  color: string
}

/** Tên theo sơ đồ "Luồng trạng thái Kế hoạch" (25/09/2026); "Bản nháp" là của phần mềm. */
export const PLAN_STAGE_META: Record<PlanStage, StatusMeta> = {
  DRAFT: { label: 'Bản nháp', tone: 'default', color: 'default' },
  PENDING_APPROVAL: { label: 'Chờ duyệt phân công', tone: 'warning', color: 'warning' },
  REJECTED: { label: 'Từ chối phân công', tone: 'danger', color: 'error' },
  APPROVED: { label: 'Đã duyệt phân công', tone: 'default', color: 'default' },
  IN_PROGRESS: { label: 'Đang thực hiện', tone: 'processing', color: 'processing' },
  COMPLETED: { label: 'Hoàn thành', tone: 'success', color: 'success' },
}

export const INSPECTION_STATUS_META: Record<InspectionStatus, StatusMeta> = {
  ASSIGNED: { label: 'Đã phân công', tone: 'default', color: 'default' },
  IN_PROGRESS: { label: 'Đang đánh giá', tone: 'processing', color: 'processing' },
  SUBMITTED: { label: 'Đã nộp', tone: 'warning', color: 'warning' },
  AWAITING_ACK: { label: 'Chờ xác nhận biên bản', tone: 'warning', color: 'warning' },
  COMPLETED: { label: 'Hoàn thành', tone: 'success', color: 'success' },
  CANCELLED: { label: 'Đã huỷ', tone: 'default', color: 'default' },
}

export const FINDING_STATUS_META: Record<FindingStatus, StatusMeta> = {
  OPEN: { label: 'Chờ phản hồi', tone: 'warning', color: 'warning' },
  CONFIRMED: { label: 'Chờ khắc phục', tone: 'processing', color: 'processing' },
  APPEALED: { label: 'Đang khiếu nại', tone: 'warning', color: 'warning' },
  APPEAL_MEETING: { label: 'Họp khiếu nại', tone: 'warning', color: 'magenta' },
  REMEDIATING: { label: 'Đang khắc phục', tone: 'processing', color: 'processing' },
  PENDING_VERIFICATION: { label: 'Chờ nghiệm thu', tone: 'warning', color: 'warning' },
  CLOSED: { label: 'Đã đóng', tone: 'success', color: 'success' },
  DISMISSED: { label: 'Đã huỷ bỏ', tone: 'default', color: 'default' },
}

export const FINDING_EVENT_ACTION_META: Record<FindingEventAction, StatusMeta> = {
  CREATED: { label: 'Ghi nhận điểm không phù hợp', tone: 'default', color: 'gray' },
  CONFIRMED: { label: 'Xác nhận vi phạm', tone: 'default', color: 'gray' },
  APPEALED: { label: 'Gửi khiếu nại', tone: 'warning', color: 'gray' },
  APPEAL_REVIEWERS_ADDED: { label: 'Mời thêm người thẩm định', tone: 'processing', color: 'gray' },
  APPEAL_REVIEWED: { label: 'Thẩm định viên cho ý kiến', tone: 'processing', color: 'blue' },
  APPEAL_MEETING: { label: 'Chuyển sang họp thống nhất', tone: 'warning', color: 'magenta' },
  APPEAL_UPHELD: { label: 'Bác khiếu nại, giữ nguyên lỗi', tone: 'danger', color: 'gray' },
  APPEAL_DISMISSED: { label: 'Chấp thuận khiếu nại, bỏ lỗi', tone: 'success', color: 'green' },
  REMEDIATION_PLANNED: { label: 'Lập biện pháp khắc phục (quy trình cũ)', tone: 'processing', color: 'gray' },
  REMEDIATION_SUBMITTED: { label: 'Đánh dấu đã khắc phục', tone: 'processing', color: 'gray' },
  VERIFY_PASSED: { label: 'Thẩm tra đạt, đóng lỗi', tone: 'success', color: 'green' },
  VERIFY_FAILED: { label: 'Thẩm tra không đạt', tone: 'danger', color: 'red' },
  OVERDUE: { label: 'Quá hạn khắc phục, tần suất +1', tone: 'danger', color: 'red' },
}

/** Tab của trang Biên bản. "Trễ hạn" là phiếu chưa nộp đã qua hạn chấm; chỉ tab này có huy hiệu đỏ. */
export function inspectionTabs(counts?: InspectionCounts): ViewTabItem[] {
  return [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'LATE', label: 'Trễ hạn', count: counts?.late || undefined },
    { key: 'ASSIGNED', label: withCount('Đã phân công', counts?.assigned) },
    { key: 'IN_PROGRESS', label: withCount('Đang đánh giá', counts?.inProgress) },
    { key: 'SUBMITTED', label: withCount('Đã nộp', counts?.submitted) },
    { key: 'AWAITING_ACK', label: withCount('Chờ xác nhận', counts?.awaitingAck) },
    { key: 'COMPLETED', label: 'Hoàn thành' },
    { key: 'CANCELLED', label: 'Đã huỷ' },
  ]
}

export const ITEM_RESULT_META: Record<ItemResult, StatusMeta> = {
  PASS: { label: 'Đạt', tone: 'success', color: 'success' },
  FAIL: { label: 'Không đạt', tone: 'danger', color: 'error' },
  NA: { label: 'K/A', tone: 'default', color: 'default' },
  UNRATED: { label: 'Chưa chấm', tone: 'warning', color: 'warning' },
}

const withCount = (label: string, count?: number) => (count ? `${label} (${count})` : label)

/** Tab của trang Kế hoạch, theo việc cần làm. "Đang triển khai" gồm kế hoạch đã duyệt chưa hoàn thành, "Trễ hạn" là một phần của nó. Huy hiệu đỏ chỉ dành cho việc phải xử lý. */
export function planViewTabs(counts?: PlanViewCounts): ViewTabItem[] {
  return [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'PENDING', label: 'Chờ duyệt', count: counts?.pending || undefined },
    { key: 'RUNNING', label: withCount('Đang triển khai', counts?.running) },
    { key: 'LATE', label: 'Trễ hạn', count: counts?.late || undefined },
    { key: 'DONE', label: withCount('Hoàn thành', counts?.done) },
    { key: 'DRAFT', label: withCount('Nháp, bị từ chối', counts?.draft) },
  ]
}

/** Tab trạng thái của danh sách lỗi (đặt dưới bộ lọc, trên bảng). */
export function findingStatusTabs(pendingCount?: number): ViewTabItem[] {
  return [
    { key: 'ALL', label: 'Tất cả' },
    { key: 'PENDING_REVIEW', label: 'Chờ tôi thẩm định', count: pendingCount || undefined },
    { key: 'OPEN', label: 'Chờ phản hồi' },
    { key: 'APPEALED', label: 'Đang khiếu nại' },
    { key: 'APPEAL_MEETING', label: 'Họp khiếu nại' },
    { key: 'CONFIRMED', label: 'Chờ khắc phục' },
    { key: 'PENDING_VERIFICATION', label: 'Chờ nghiệm thu' },
    { key: 'CLOSED', label: 'Đã đóng' },
  ]
}
