import { ClockCircleOutlined } from '@ant-design/icons'
import { Card } from 'antd-mobile'
import dayjs from 'dayjs'
import { FINDING_STATUS_META } from '../../constants/status'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'
import { QcCardFooter, type QcCardAction } from './QcCardFooter'
import { RestaurantLogo } from './RestaurantLogo'

interface Props {
  finding: FindingResponse
  canRespond: boolean
  canRemediate: boolean
  canVerify?: boolean
  onAction: (finding: FindingResponse, action: FindingActionType) => void
  onOpenDetails: (id: number) => void
}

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

  const actions: QcCardAction[] = []
  if (f.status === 'OPEN' && canRespond) {
    actions.push({ label: 'Khiếu nại', secondary: true, onClick: () => onAction(f, 'APPEAL') }, { label: 'Xác nhận', onClick: () => onAction(f, 'CONFIRM') })
  } else if ((f.status === 'CONFIRMED' || f.status === 'REMEDIATING') && canRemediate) {
    actions.push({ label: 'Đã khắc phục', onClick: () => onAction(f, 'SUBMIT_REMEDIATION') })
  } else if (f.status === 'PENDING_VERIFICATION' && canVerify) {
    actions.push({ label: 'Nghiệm thu', onClick: () => onAction(f, 'VERIFY') })
  }

  return (
    <Card className="qc-task-card">
      <div>
        <div className="qc-card__bar">
          <span className={`qc-status qc-tone--${statusTone(f.status)}`}>{statusLabel}</span>
          {f.deadlineDate && isOpen && (
            <span className={`qc-card__fact qc-tone--${dueTone}`}>
              <ClockCircleOutlined aria-hidden="true" />
              {overdueDays > 0 ? `Quá hạn ${overdueDays} ngày` : `Hạn ${formatDate(f.deadlineDate)}`}
            </span>
          )}
        </div>

        <div className="qc-card__place">
          <RestaurantLogo name={f.restaurantName} />
          <div className="qc-card__place-info">
            <h3 className="qc-card__title">{f.restaurantName}</h3>
            {/* Chỉ mức cao (M3, M4) mới tô đỏ; mức thấp để chữ thường cho thẻ nhẹ mắt */}
            <div className="qc-card__meta" title={f.criterionCode}>
              <span className={f.riskLevelCode === 'M3' || f.riskLevelCode === 'M4' ? 'qc-tone--red' : undefined}>
                Mức {f.riskLevelCode} – {f.riskLevelName}
              </span>
              {f.violationCount > 1 && ` · Lần ${f.violationCount}`}
            </div>
          </div>
        </div>
        <div className="qc-card__text qc-card__text--clamp">{f.criterionName}</div>
        {note && <div className="qc-card__meta qc-card__meta--clamp">{note}</div>}
        {info && <div className="qc-card__note">{info}</div>}
      </div>
      <QcCardFooter subject={`lỗi #${f.id}`} onOpen={() => onOpenDetails(f.id)} actions={actions} />
    </Card>
  )
}
