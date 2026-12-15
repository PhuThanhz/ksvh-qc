import { ClockCircleOutlined, RightOutlined, ThunderboltFilled } from '@ant-design/icons'
import { Button, Card } from 'antd-mobile'
import { useNavigate } from 'react-router'
import { useSession } from '@/features/auth'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'
import { dueInfo, type DueTone } from './taskDue'

/** Nhãn trạng thái phiếu và màu chữ kiểu iOS (chấm + chữ, không tô nền). */
const STATUS_META: Record<InspectionResponse['status'], { label: string; tone: string }> = {
  ASSIGNED: { label: 'Chưa chấm', tone: 'blue' },
  IN_PROGRESS: { label: 'Đang chấm', tone: 'orange' },
  SUBMITTED: { label: 'Đang xử lý lỗi', tone: 'purple' },
  AWAITING_ACK: { label: 'Chờ CHT xác nhận', tone: 'orange' },
  COMPLETED: { label: 'Hoàn thành', tone: 'green' },
  CANCELLED: { label: 'Đã huỷ', tone: 'gray' },
}

const DUE_TONE: Record<DueTone, string> = { overdue: 'red', today: 'orange', soon: 'orange', normal: 'gray', none: 'gray' }

const scoreTone = (score: number) => (score >= 85 ? 'green' : score >= 70 ? 'orange' : 'red')

interface Props {
  inspection: InspectionResponse
  canPerform?: boolean
}

export function QcInspectionCard({ inspection: t, canPerform = true }: Props) {
  const navigate = useNavigate()
  const { user } = useSession()
  const meta = STATUS_META[t.status] ?? STATUS_META.ASSIGNED
  const isActive = t.status === 'ASSIGNED' || t.status === 'IN_PROGRESS'
  const ratedCount = t.passedCriteria + t.failedCriteria + t.naCriteria
  const score = t.adjustedComplianceScore ?? t.complianceScore
  // Danh sách có thể gồm phiếu của cả đội: chỉ người được giao mới có nút chấm, phiếu người khác hiện tên người chấm.
  const isMine = user?.id === undefined || t.inspectorId == null || t.inspectorId === user.id
  const canExecute = canPerform && isMine && isActive
  const due = isActive ? dueInfo(t.dueDate) : null
  const open = () => navigate(`/qc/execute/${t.id}`)

  const kind = INSPECTION_KIND_LABEL[t.inspectionType]
  const mode = t.inspectionMode === 'REMOTE' ? 'Từ xa' : 'Tại nhà hàng'
  const template = t.topicNames.length > 0 ? t.topicNames.join(', ') : t.templateName || 'Mẫu kiểm tra tiêu chuẩn'
  const progress = t.totalCriteria > 0 ? Math.round((ratedCount / t.totalCriteria) * 100) : 0

  return (
    <Card className="qc-task-card">
      <div>
        <div className="qc-card__top">
          <div className="qc-card__title">{t.restaurantName ?? `Cơ sở #${t.restaurantId}`}</div>
          <span className={`qc-status qc-tone--${meta.tone}`}>{meta.label}</span>
        </div>
        <div className="qc-card__meta">
          {t.code} · {t.inspectionType === 'SURPRISE' && <ThunderboltFilled className="qc-tone--orange" style={{ fontSize: 11 }} />}
          {kind} · {mode}
        </div>
        <div className="qc-card__sub qc-card__meta--clamp">{template}</div>
        {!isMine && (
          <div className="qc-card__sub">
            Người chấm: <span style={{ color: 'var(--ios-label)' }}>{t.inspectorName ?? '—'}</span>
          </div>
        )}

        <div className="qc-card__facts">
          {due && (
            <span className={`qc-card__fact qc-tone--${DUE_TONE[due.tone]}`}>
              <ClockCircleOutlined />
              {t.dueDate ? `${due.label} · Hạn ${formatDate(t.dueDate)}` : due.label}
            </span>
          )}
          {score != null ? (
            <>
              <span className="qc-card__fact">
                {t.passedCriteria} đạt · <span className={t.failedCriteria > 0 ? 'qc-tone--red' : undefined}>{t.failedCriteria} lỗi</span>
              </span>
              <span className={`qc-card__fact qc-card__score qc-tone--${scoreTone(Number(score))}`} style={{ marginLeft: 'auto' }}>
                {Number(score).toFixed(1)}%
              </span>
            </>
          ) : (
            t.status === 'IN_PROGRESS' &&
            t.totalCriteria > 0 && (
              <span className="qc-card__fact">
                Đã chấm {ratedCount}/{t.totalCriteria}
              </span>
            )
          )}
        </div>
        {score == null && t.status === 'IN_PROGRESS' && t.totalCriteria > 0 && (
          <div className="qc-meter" aria-hidden>
            <div className="qc-meter__fill" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>

      {canExecute ? (
        <div className="qc-card__actions">
          <Button className={`qc-btn ${t.status === 'IN_PROGRESS' ? 'qc-btn--filled' : 'qc-btn--tinted'}`} onClick={open}>
            {t.status === 'IN_PROGRESS' ? 'Tiếp tục chấm' : t.inspectionMode === 'REMOTE' ? 'Bắt đầu chấm từ xa' : 'Bắt đầu kiểm tra'}
          </Button>
        </div>
      ) : (
        <button type="button" className="qc-link" onClick={open}>
          Xem biên bản <RightOutlined />
        </button>
      )}
    </Card>
  )
}
