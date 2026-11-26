import type { CriterionRating } from '@/features/inspections/components/InspectionCriterionCard'

/** Lý do một tiêu chí chưa đủ điều kiện gửi (giữ nguyên luật kiểm tra cũ của màn chấm). */
export type MissingRequirement = 'UNRATED' | 'FAIL_COMMENT' | 'FAIL_EVIDENCE' | 'FAIL_BOTH' | 'NA_REASON'

export const MISSING_MESSAGE: Record<MissingRequirement, string> = {
  UNRATED: 'Chưa chấm tiêu chí này',
  FAIL_COMMENT: 'Thiếu mô tả lỗi (bắt buộc)',
  FAIL_EVIDENCE: 'Thiếu ảnh/video bằng chứng (bắt buộc)',
  FAIL_BOTH: 'Thiếu mô tả lỗi và ảnh/video bằng chứng (bắt buộc)',
  NA_REASON: 'Thiếu lý do chọn N/A (bắt buộc)',
}

export function getMissingRequirement(rating: CriterionRating): MissingRequirement | null {
  if (rating.result === 'UNRATED') return 'UNRATED'
  if (rating.result === 'FAIL') {
    const noComment = !rating.comment?.trim()
    const noEvidence = !rating.evidenceUrls?.trim()
    if (noComment && noEvidence) return 'FAIL_BOTH'
    if (noComment) return 'FAIL_COMMENT'
    if (noEvidence) return 'FAIL_EVIDENCE'
  }
  if (rating.result === 'NA' && !rating.comment?.trim()) return 'NA_REASON'
  return null
}

/** id DOM của thẻ tiêu chí – dùng để cuộn tới khi bấm Gửi mà còn thiếu. */
export const criterionAnchorId = (criterionId: number) => `criterion-${criterionId}`
