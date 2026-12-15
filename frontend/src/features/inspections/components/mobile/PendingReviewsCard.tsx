import { Button, Card } from 'antd-mobile'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type { FindingResponse } from '@/features/inspections/inspection.types'

interface Props {
  pendingReviews: FindingResponse[]
  onOpenAction: (f: FindingResponse, a: FindingActionType) => void
}

/** Khiếu nại đang chờ người dùng thẩm định: tiêu đề mục + mỗi khiếu nại một thẻ. */
export function PendingReviewsCard({ pendingReviews, onOpenAction }: Props) {
  if (!pendingReviews.length) return null

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="qc-section-header">
        <span className="qc-section-header__title">Chờ bạn thẩm định ({pendingReviews.length})</span>
      </div>
      <div className="qc-card-grid">
        {pendingReviews.map((f) => (
          <Card key={f.id} className="qc-task-card">
            <div>
              <div className="qc-card__top">
                <div className="qc-card__title">{f.restaurantName}</div>
                <span className="qc-status qc-tone--orange">Chờ thẩm định</span>
              </div>
              <div className="qc-card__text qc-card__text--clamp">{f.criterionName}</div>
              <div className="qc-card__meta">Lỗi #{f.id}</div>
              {f.appealReason && <div className="qc-card__note">Lý do khiếu nại: {f.appealReason}</div>}
            </div>
            <div className="qc-card__actions">
              <Button className="qc-btn qc-btn--filled" onClick={() => onOpenAction(f, 'SUBMIT_REVIEW')}>
                Thẩm định khiếu nại
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
