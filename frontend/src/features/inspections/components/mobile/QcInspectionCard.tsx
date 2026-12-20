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
import { QcCardFooter } from './QcCardFooter'
import { RestaurantLogo } from './RestaurantLogo'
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

/** Chữ cái đầu của tên gọi (từ cuối trong họ tên tiếng Việt). */
const givenNameInitial = (fullName: string) => fullName.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase() ?? ''

function Meter({ percent, tone }: { percent: number; tone: string }) {
  return (
    <div className="qc-meter" aria-hidden="true">
      <div className={`qc-meter__fill qc-meter__fill--${tone}`} style={{ width: `${Math.min(100, percent)}%` }} />
    </div>
  )
}

interface Props {
  inspection: InspectionResponse
  canPerform?: boolean
  showSubmissionTime?: boolean
  /** Cửa hàng trưởng xem biên bản: ẩn tên người chấm, có nút xác nhận đã xem. */
  store?: { onAcknowledge: () => void; pending: boolean }
}

export function QcInspectionCard({ inspection: t, canPerform = true, showSubmissionTime = false, store }: Props) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const { user } = useSession()
  const accept = useAcceptInspection()
  const needsAcceptance = isAwaitingAcceptance(t)
  const meta = t.status === 'ASSIGNED'
    ? { label: needsAcceptance ? 'Chờ nhận việc' : 'Đã nhận', tone: 'blue' }
    : store && t.status === 'AWAITING_ACK' ? { label: 'Chờ bạn xác nhận', tone: 'orange' } : STATUS_META[t.status]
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

  return (
    <Card className="qc-task-card qc-work-card">
      <div>
        <div className="qc-card__bar">
          <span className={`qc-status qc-tone--${meta.tone}`}>{meta.label}</span>
          {due && t.dueDate ? (
            <span className={`qc-card__fact qc-tone--${DUE_TONE[due.tone]}`} title={`Hạn ${formatDate(t.dueDate)}`}>
              <ClockCircleOutlined aria-hidden="true" />
              {due.label}
            </span>
          ) : (
            <span className="qc-card__code">{t.code}</span>
          )}
        </div>

        <div className="qc-card__place">
          <RestaurantLogo name={t.restaurantName} />
          <div className="qc-card__place-info">
            <h3 className="qc-card__title">{t.restaurantName ?? `Cơ sở #${t.restaurantId}`}</h3>
            <div className="qc-card__meta">
              {t.inspectionType === 'SURPRISE' && <ThunderboltFilled className="qc-card__bolt" aria-hidden="true" />}
              {kind} · {mode}
            </div>
          </div>
        </div>
        <div className="qc-card__template">{template}</div>

        {score != null ? (
          <div className="qc-card__result">
            <div className="qc-card__result-row">
              <span className={`qc-card__score qc-tone--${scoreTone(Number(score))}`}>{formatDecimal(Number(score))}%</span>
              <span>
                {t.passedCriteria} đạt · <span className={t.failedCriteria > 0 ? 'qc-tone--red' : undefined}>{t.failedCriteria} lỗi</span>
              </span>
            </div>
            <Meter percent={Number(score)} tone={scoreTone(Number(score))} />
          </div>
        ) : (
          t.status === 'IN_PROGRESS' && t.totalCriteria > 0 && (
            <div className="qc-card__result">
              <div className="qc-card__result-row">
                <span>Tiến độ chấm</span>
                <span>{ratedCount}/{t.totalCriteria}</span>
              </div>
              <Meter percent={(ratedCount / t.totalCriteria) * 100} tone="blue" />
            </div>
          )
        )}
        {store && t.submittedAt && <div className="qc-card__meta">Chấm ngày {formatDate(t.submittedAt)}</div>}
        {showSubmissionTime && t.submittedAt && (
          <div className="qc-card__meta">Đã nộp lúc {SUBMISSION_TIME.format(new Date(t.submittedAt))}</div>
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
      ) : store && t.status === 'AWAITING_ACK' ? (
        <QcCardFooter openLabel="Xem biên bản" subject={t.code} onOpen={open}
          actions={[{ label: 'Xác nhận', onClick: store.onAcknowledge, disabled: store.pending }]} />
      ) : (
        <button type="button" className="qc-card__foot" onClick={open} aria-label={`Xem biên bản ${t.code}`}>
          {!store && !isMine && t.inspectorName && (
            <>
              <span className="qc-card__avatar" aria-hidden="true">{givenNameInitial(t.inspectorName)}</span>
              <span className="qc-card__person" title={`Người chấm: ${t.inspectorName}`}>{t.inspectorName}</span>
            </>
          )}
          <span className="qc-card__open">Xem biên bản <RightOutlined aria-hidden="true" /></span>
        </button>
      )}
    </Card>
  )
}
