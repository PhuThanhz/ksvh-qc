import { formatDecimal } from '@/utils/format-number'
import { ClockCircleOutlined, RightOutlined, ThunderboltFilled } from '@ant-design/icons'
import { Button, Card } from 'antd-mobile'
import { useLocation, useNavigate } from 'react-router'
import { useSession } from '@/features/auth'
import { mobileToast } from '@/components/feedback/mobileFeedback'
import { useAcceptInspection } from '@/features/inspections/hooks/useInspectionData'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL } from '@/features/inspections/inspection.types'
import { getErrorMessage } from '@/lib/http'
import { formatDate } from '@/utils/format-date'
import { dueInfo, type DueTone } from './taskDue'
import { isAwaitingAcceptance } from './taskFilters'

/** Nhãn và màu trạng thái phiếu. */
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
const SUBMISSION_TIME = new Intl.DateTimeFormat('vi-VN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Ho_Chi_Minh' })

interface Props {
  inspection: InspectionResponse
  canPerform?: boolean
  showSubmissionTime?: boolean
}

export function QcInspectionCard({ inspection: t, canPerform = true, showSubmissionTime = false }: Props) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { user } = useSession()
  const accept = useAcceptInspection()
  const needsAcceptance = isAwaitingAcceptance(t)
  const meta = t.status === 'ASSIGNED'
    ? { label: needsAcceptance ? 'Chờ nhận việc' : 'Đã nhận', tone: 'blue' }
    : STATUS_META[t.status]
  const isActive = t.status === 'ASSIGNED' || t.status === 'IN_PROGRESS'
  const ratedCount = t.passedCriteria + t.failedCriteria + t.naCriteria
  const score = t.adjustedComplianceScore ?? t.complianceScore
  // Danh sách có thể gồm phiếu của cả đội: chỉ người được giao mới có nút chấm, phiếu người khác hiện tên người chấm.
  const isMine = Boolean(user && t.inspectorId === user.id)
  const canExecute = canPerform && isMine && isActive
  const due = isActive ? dueInfo(t.dueDate) : null
  const open = () => navigate(`/qc/execute/${t.id}`, { state: { returnTo: pathname + search } })
  const onAccept = async () => {
    try {
      await accept.mutateAsync(t.id)
      mobileToast.success('Đã nhận việc')
    } catch (error) {
      mobileToast.fail(getErrorMessage(error))
    }
  }

  const kind = INSPECTION_KIND_LABEL[t.inspectionType]
  const mode = t.inspectionMode === 'REMOTE' ? 'Từ xa' : 'Tại nhà hàng'
  const template = t.topicNames.length > 0 ? t.topicNames.join(', ') : t.templateName || 'Mẫu kiểm tra tiêu chuẩn'
  const progress = t.totalCriteria > 0 ? Math.round((ratedCount / t.totalCriteria) * 100) : 0

  return (
    <Card className="qc-task-card qc-work-card">
      <div>
        <div className="qc-card__top">
          <h3 className="qc-card__title">{t.restaurantName ?? `Cơ sở #${t.restaurantId}`}</h3>
          <span className={`qc-status qc-tone--${meta.tone}`}>{meta.label}</span>
        </div>
        <div className="qc-card__meta">
          <span>{t.code}</span> ·{' '}
          {t.inspectionType === 'SURPRISE' && <ThunderboltFilled className="qc-tone--orange" style={{ fontSize: 11 }} aria-hidden="true" />}
          {kind} · {mode}
        </div>
        <div className="qc-card__sub qc-card__meta--clamp">{template}</div>
        {!isMine && (
          <div className="qc-card__sub">
            Người chấm: <span style={{ color: 'var(--ios-label)' }}>{t.inspectorName ?? '—'}</span>
          </div>
        )}

        <div className="qc-card__facts">
          {showSubmissionTime && t.submittedAt && (
            <span className="qc-card__fact qc-tone--green">Đã nộp lúc {SUBMISSION_TIME.format(new Date(t.submittedAt))}</span>
          )}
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
                {formatDecimal(Number(score))}%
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
          {needsAcceptance && <Button className="qc-btn qc-btn--gray" onClick={open}>Xem phiếu</Button>}
          <Button
            className={`qc-btn ${needsAcceptance || t.status === 'IN_PROGRESS' ? 'qc-btn--filled' : 'qc-btn--tinted'}`}
            onClick={needsAcceptance ? onAccept : open}
            loading={accept.isPending}
          >
            {needsAcceptance ? 'Nhận việc' : t.status === 'IN_PROGRESS' ? 'Tiếp tục chấm' : t.inspectionMode === 'REMOTE' ? 'Bắt đầu chấm từ xa' : 'Mở check-in GPS'}
          </Button>
        </div>
      ) : (
        <button type="button" className="qc-link" onClick={open}>
          Xem biên bản <RightOutlined aria-hidden="true" />
        </button>
      )}
    </Card>
  )
}
