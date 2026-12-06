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
}

const RISK_TONE: Record<string, string> = { M1: 'low', M2: 'medium', M3: 'high', M4: 'critical' }

/** Nhãn trạng thái dịu màu theo nhóm: chờ phản hồi/khiếu nại (cam), đang xử lý (xanh), xong (xanh lá). */
function statusTone(status: FindingResponse['status']): string {
  if (status === 'CLOSED') return 'done'
  if (status === 'DISMISSED') return 'muted'
  if (status === 'CONFIRMED' || status === 'REMEDIATING') return 'active'
  return 'waiting'
}

export function MobileFindingCard({ finding: f, canRespond, canRemediate, canVerify = false, onAction }: Props) {
  const isOpen = f.status !== 'CLOSED' && f.status !== 'DISMISSED'
  const overdueDays = f.deadlineDate && isOpen ? dayjs().startOf('day').diff(dayjs(f.deadlineDate), 'day') : 0
  const statusLabel = FINDING_STATUS_META[f.status]?.label ?? f.status
  // Mô tả tự sinh ("Phát hiện lỗi [mã] tại …: tên tiêu chí") chỉ lặp lại tiêu chí → ẩn; chỉ hiện ghi chú thật của chuyên viên.
  const rawNote = f.description?.trim()
  const note = rawNote && !rawNote.startsWith('Phát hiện lỗi') && !rawNote.includes(f.criterionName) ? rawNote : null
  const dueTone = overdueDays > 0 ? 'late' : overdueDays >= -2 ? 'soon' : 'normal'

  return (
    <Card className="qc-task-card qc-finding-card">
      <div className="qc-finding-card__top">
        <div className="qc-finding-card__restaurant">{f.restaurantName}</div>
        <span className={`qc-finding-card__status qc-finding-card__status--${statusTone(f.status)}`}>{statusLabel}</span>
      </div>

      <div className="qc-finding-card__criterion">{f.criterionName}</div>

      {note && <div className="qc-finding-card__note">{note}</div>}

      <div className="qc-finding-card__chips">
        <span
          className={`qc-finding-card__chip qc-finding-card__risk qc-finding-card__risk--${RISK_TONE[f.riskLevelCode] ?? 'medium'}`}
          title={`${f.riskLevelCode} · ${f.riskLevelName} · ${f.criterionCode}`}
        >
          {f.riskLevelCode} · {f.riskLevelName}
        </span>
        {f.violationCount > 1 && <span className="qc-finding-card__chip">Lần {f.violationCount}</span>}
        {f.deadlineDate && isOpen && (
          <span className={`qc-finding-card__chip qc-finding-card__due--${dueTone}`}>
            {overdueDays > 0 ? `Quá hạn ${overdueDays} ngày` : `Hạn ${formatDate(f.deadlineDate)}`}
          </span>
        )}
      </div>

      <div>
        {f.status === 'OPEN' && canRespond && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 10 }}>
            <Button size="small" color="primary" onClick={() => onAction(f, 'CONFIRM')}>
              Xác nhận lỗi
            </Button>
            <Button size="small" fill="outline" onClick={() => onAction(f, 'APPEAL')}>
              Khiếu nại
            </Button>
          </div>
        )}

        {f.status === 'APPEALED' && (
          <div style={{ marginTop: 8, fontSize: 12, color: 'var(--app-text-body)', textAlign: 'center', background: 'var(--app-surface-sunken)', padding: 6, borderRadius: 6 }}>
            Đang thẩm định khiếu nại · Hội đồng gồm {f.appealReviews?.length || 2} người
          </div>
        )}

        {f.status === 'APPEAL_MEETING' && (
          <div style={{ marginTop: 8, fontSize: 12, color: 'var(--app-text-body)', textAlign: 'center', background: 'var(--app-surface-sunken)', padding: 6, borderRadius: 6 }}>
            Đang họp thống nhất bất đồng · Quản lý KSVH chủ trì
          </div>
        )}

        {f.status === 'CONFIRMED' && canRemediate && (
          <Button block size="small" color="primary" style={{ marginTop: 10 }} onClick={() => onAction(f, 'REMEDIATION_PLAN')}>
            Lập kế hoạch khắc phục
          </Button>
        )}

        {f.status === 'REMEDIATING' && canRemediate && (
          <Button block size="small" color="success" style={{ marginTop: 10 }} onClick={() => onAction(f, 'SUBMIT_REMEDIATION')}>
            Gửi ảnh / Bằng chứng khắc phục
          </Button>
        )}

        {f.status === 'PENDING_VERIFICATION' &&
          (canVerify ? (
            <Button block size="small" color="primary" style={{ marginTop: 10 }} onClick={() => onAction(f, 'VERIFY')}>
              Nghiệm thu khắc phục
            </Button>
          ) : (
            <div style={{ marginTop: 8, fontSize: 12, color: 'var(--app-text-body)', textAlign: 'center', background: 'var(--app-surface-sunken)', padding: 6, borderRadius: 6 }}>
              Đã gửi khắc phục · Đang chờ Chuyên viên KSVH nghiệm thu
            </div>
          ))}
      </div>
    </Card>
  )
}
