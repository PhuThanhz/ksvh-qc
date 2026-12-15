import { Button, Card } from 'antd-mobile'
import { confirmMobile, mobileToast } from '@/components/feedback/mobileFeedback'
import { useInspectionMutations, useInspections } from '@/features/inspections/hooks/useInspectionData'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { getErrorMessage } from '@/lib/http'
import { formatDateTime } from '@/utils/format-date'

/**
 * Phiếu không có lỗi đang chờ CHT xác nhận "đã xem" (DOMAIN_SPEC §4 bước 3).
 * Server chỉ trả phiếu thuộc nhà hàng CHT quản lý và tự kiểm tra đúng CHT khi xác nhận.
 */
export function AckInspectionList() {
  const { data } = useInspections({ status: 'AWAITING_ACK', page: 0, size: 50 })
  const { acknowledge } = useInspectionMutations()
  const items = data?.items ?? []

  if (items.length === 0) return null

  const onAck = async (ins: InspectionResponse) => {
    const ok = await confirmMobile({
      title: 'Xác nhận đã xem phiếu?',
      content: `${ins.code} · ${ins.restaurantName ?? ''}: không có lỗi. Sau khi xác nhận, phiếu hoàn thành.`,
    })
    if (!ok) return
    try {
      await acknowledge.mutateAsync(ins.id)
      mobileToast.success('Đã xác nhận, phiếu hoàn thành')
    } catch (err) {
      mobileToast.fail(getErrorMessage(err))
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="qc-section-header">
        <span className="qc-section-header__title">Chờ bạn xác nhận đã xem ({items.length})</span>
      </div>
      <div className="qc-card-grid">
        {items.map((ins) => (
          <Card key={ins.id} className="qc-task-card">
            <div>
              <div className="qc-card__top">
                <div className="qc-card__title">{ins.restaurantName}</div>
                <span className="qc-status qc-tone--green">Không có lỗi</span>
              </div>
              <div className="qc-card__meta">
                {ins.code} · {ins.passedCriteria}/{ins.totalCriteria} tiêu chí đạt
              </div>
              <div className="qc-card__sub">
                Chuyên viên {ins.inspectorName ?? '—'}
                {ins.submittedAt ? ` · Gửi ${formatDateTime(ins.submittedAt)}` : ''}
              </div>
            </div>
            <div className="qc-card__actions">
              <Button className="qc-btn qc-btn--tinted" loading={acknowledge.isPending} onClick={() => void onAck(ins)}>
                Xác nhận đã xem
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
