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
  const note = f.description?.trim()

  return (
    <Card className="qc-task-card qc-finding-card">
      <div className="qc-finding-card__top">
        <div className="qc-finding-card__restaurant">{f.restaurantName}</div>
        <span className={`qc-finding-card__status qc-finding-card__status--${statusTone(f.status)}`}>{statusLabel}</span>
      </div>

      <div className="qc-finding-card__criterion">{f.criterionName}</div>

      <div className="qc-finding-card__meta">
        <span className={`qc-finding-card__risk qc-finding-card__risk--${RISK_TONE[f.riskLevelCode] ?? 'medium'}`}>
          {f.riskLevelCode} · {f.riskLevelName}
        </span>
        <span>{f.criterionCode}</span>
        {f.violationCount > 1 && <span>Lần {f.violationCount}</span>}
      </div>

      {note && <div className="qc-finding-card__note">{note}</div>}

      {f.deadlineDate && isOpen && (
        <div className={overdueDays > 0 ? 'qc-finding-card__due qc-finding-card__due--late' : 'qc-finding-card__due'}>
          Hạn khắc phục {formatDate(f.deadlineDate)}
          {overdueDays > 0 && <span> · quá hạn {overdueDays} ngày</span>}
        </div>
      )}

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
