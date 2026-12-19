import { ClockCircleOutlined, RightOutlined } from '@ant-design/icons'
import { Button, Card } from 'antd-mobile'
import dayjs from 'dayjs'
import { FINDING_STATUS_META } from '../../constants/status'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

interface Props {
  finding: FindingResponse
  canRespond: boolean
  canRemediate: boolean
  canVerify?: boolean
  onAction: (finding: FindingResponse, action: FindingActionType) => void
  onOpenDetails: (id: number) => void
}

/** Màu mức rủi ro M1–M4: xanh lá → cam → đỏ. */
const RISK_TONE: Record<string, string> = { M1: 'green', M2: 'orange', M3: 'red', M4: 'red' }

/** Màu trạng thái theo nhóm: chờ phản hồi/khiếu nại (cam), đang xử lý (xanh), xong (xanh lá), bỏ lỗi (xám). */
function statusTone(status: FindingResponse['status']): string {
  if (status === 'CLOSED') return 'green'
  if (status === 'DISMISSED') return 'gray'
  if (status === 'CONFIRMED' || status === 'REMEDIATING') return 'blue'
  return 'orange'
}

export function MobileFindingCard({ finding: f, canRespond, canRemediate, canVerify = false, onAction, onOpenDetails }: Props) {
  const isOpen = f.status !== 'CLOSED' && f.status !== 'DISMISSED'
  const overdueDays = f.deadlineDate && isOpen ? dayjs().startOf('day').diff(dayjs(f.deadlineDate), 'day') : 0
  const statusLabel = FINDING_STATUS_META[f.status]?.label ?? f.status
  // Mô tả tự sinh ("Phát hiện lỗi [mã] tại …: tên tiêu chí") chỉ lặp lại tiêu chí → ẩn; chỉ hiện ghi chú thật của chuyên viên.
  const rawNote = f.description?.trim()
  const note = rawNote && !rawNote.startsWith('Phát hiện lỗi') && !rawNote.includes(f.criterionName) ? rawNote : null
  const dueTone = overdueDays > 0 ? 'red' : overdueDays >= -2 ? 'orange' : 'gray'

  const info =
    f.status === 'APPEALED'
      ? `Đang thẩm định khiếu nại · Hội đồng ${f.appealReviews?.length || 2} người`
      : f.status === 'APPEAL_MEETING'
        ? 'Đang họp thống nhất · Quản lý KSVH chủ trì'
        : f.status === 'PENDING_VERIFICATION' && !canVerify
          ? 'Đã gửi khắc phục · Chờ Chuyên viên KSVH nghiệm thu'
          : null

  return (
    <Card className="qc-task-card">
      <div>
        <div className="qc-card__top">
          <div className="qc-card__title">{f.restaurantName}</div>
          <span className={`qc-status qc-tone--${statusTone(f.status)}`}>{statusLabel}</span>
        </div>
        <div className="qc-card__text qc-card__text--clamp">{f.criterionName}</div>
        {note && <div className="qc-card__meta qc-card__meta--clamp">{note}</div>}

        <div className="qc-card__facts" title={`${f.riskLevelCode} · ${f.riskLevelName} · ${f.criterionCode}`}>
          <span className={`qc-card__fact qc-tone--${RISK_TONE[f.riskLevelCode] ?? 'orange'}`}>
            <span className="qc-cal__dot" />
            {f.riskLevelCode} · {f.riskLevelName}
          </span>
          {f.violationCount > 1 && <span className="qc-card__fact">Lần {f.violationCount}</span>}
          {f.deadlineDate && isOpen && (
            <span className={`qc-card__fact qc-tone--${dueTone}`}>
              <ClockCircleOutlined />
              {overdueDays > 0 ? `Quá hạn ${overdueDays} ngày` : `Hạn ${formatDate(f.deadlineDate)}`}
            </span>
          )}
        </div>
        {info && <div className="qc-card__note">{info}</div>}
      </div>
      <button type="button" className="qc-finding-details" onClick={() => onOpenDetails(f.id)}>
        Xem chi tiết <RightOutlined aria-hidden="true" />
      </button>

      {f.status === 'OPEN' && canRespond && (
        <div className="qc-card__actions">
          <Button className="qc-btn qc-btn--filled" onClick={() => onAction(f, 'CONFIRM')}>
            Xác nhận lỗi
          </Button>
          <Button className="qc-btn qc-btn--gray" onClick={() => onAction(f, 'APPEAL')}>
            Khiếu nại
          </Button>
        </div>
      )}
      {f.status === 'CONFIRMED' && canRemediate && (
        <div className="qc-card__actions">
          <Button className="qc-btn qc-btn--filled" onClick={() => onAction(f, 'REMEDIATION_PLAN')}>
            Lập kế hoạch khắc phục
          </Button>
        </div>
      )}
      {f.status === 'REMEDIATING' && canRemediate && (
        <div className="qc-card__actions">
          <Button className="qc-btn qc-btn--tinted" onClick={() => onAction(f, 'SUBMIT_REMEDIATION')}>
            Gửi bằng chứng khắc phục
          </Button>
        </div>
      )}
      {f.status === 'PENDING_VERIFICATION' && canVerify && (
        <div className="qc-card__actions">
          <Button className="qc-btn qc-btn--filled" onClick={() => onAction(f, 'VERIFY')}>
            Nghiệm thu khắc phục
          </Button>
        </div>
      )}
    </Card>
  )
}
