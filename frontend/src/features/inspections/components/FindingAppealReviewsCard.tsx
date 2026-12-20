import { UserAddOutlined } from '@ant-design/icons'
import { useState } from 'react'
import { DetailSection } from '@/components/feedback/detail'
import { AddReviewersModal } from '@/features/inspections/components/AddReviewersModal'
import { ReviewerRow } from '@/features/inspections/components/ReviewerRow'
import { MAX_REVIEWERS } from '@/features/inspections/constants/reviewer'
import type { AppealVerdict, FindingResponse } from '@/features/inspections/inspection.types'
import { PERMISSIONS, usePermission } from '@/permissions'
import { formatDate } from '@/utils/format-date'

interface Props {
  finding: FindingResponse
}

const VERDICT_LABEL: Record<AppealVerdict, string> = {
  PENDING: 'Chưa có ý kiến',
  FINDING_VALID: 'Giữ lỗi',
  FINDING_INVALID: 'Bỏ lỗi',
}

/** Hội đồng thẩm định: từng người và ý kiến; Trưởng nhóm / Quản lý KSVH mời thêm người khi đang xét. */
export function FindingAppealReviewsCard({ finding }: Props) {
  const { can } = usePermission()
  const [adding, setAdding] = useState(false)
  const reviews = finding.appealReviews ?? []
  const done = reviews.filter((r) => r.verdict !== 'PENDING').length
  const canAdd = finding.status === 'APPEALED' && reviews.length < MAX_REVIEWERS && can(PERMISSIONS.FINDING.ASSIGN_REVIEWERS)

  if (reviews.length === 0 && !canAdd) return null

  return (
    <DetailSection title={reviews.length > 0 ? `Người thẩm định · ${done}/${reviews.length} đã có ý kiến` : 'Chưa có người thẩm định'}>
      <div className="reviewer-panel">
        {reviews.map((r) => (
          <div key={r.id} className="reviewer-row">
            <ReviewerRow
              name={r.reviewerName || `Người dùng #${r.reviewerId}`}
              avatarKey={r.reviewerAvatarKey}
              role={`${r.ksvhRep ? 'Phòng KSVH' : 'Quản lý vận hành (OBM)'}${r.reviewedAt ? ` · ${formatDate(r.reviewedAt)}` : ''}`}
              note={r.comment ?? undefined}
              trailing={<span className={`reviewer-row__verdict reviewer-row__verdict--${r.verdict.toLowerCase()}`}>{VERDICT_LABEL[r.verdict]}</span>}
            />
          </div>
        ))}
        {canAdd && (
          <button type="button" className="reviewer-row reviewer-row--add" onClick={() => setAdding(true)}>
            <span className="reviewer-row__avatar" aria-hidden="true"><UserAddOutlined /></span>
            Mời thêm người thẩm định
          </button>
        )}
      </div>
      {canAdd && <AddReviewersModal open={adding} finding={finding} onClose={() => setAdding(false)} />}
    </DetailSection>
  )
}
