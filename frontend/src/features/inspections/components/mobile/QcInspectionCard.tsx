import {
  CheckCircleFilled,
  EnvironmentOutlined,
  FileTextOutlined,
  RightOutlined,
  ShopOutlined,
  ThunderboltFilled,
  WifiOutlined,
} from '@ant-design/icons'
import { Button, Card, Tag } from 'antd-mobile'
import { useNavigate } from 'react-router'
import { useSession } from '@/features/auth'
import type { InspectionResponse } from '@/features/inspections/inspection.types'
import { INSPECTION_KIND_LABEL } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'
import { DUE_TONE_STYLE, dueInfo } from './taskDue'

const STATUS_META: Record<
  InspectionResponse['status'],
  { label: string; color: 'primary' | 'warning' | 'success' | 'danger' | 'default'; accent: string }
> = {
  ASSIGNED: { label: 'Chưa chấm', color: 'primary', accent: '#0b4fd8' },
  IN_PROGRESS: { label: 'Đang chấm', color: 'warning', accent: '#f59e0b' },
  SUBMITTED: { label: 'Đang xử lý lỗi', color: 'primary', accent: '#6366f1' },
  AWAITING_ACK: { label: 'Chờ CHT xác nhận', color: 'warning', accent: '#0ea5e9' },
  COMPLETED: { label: 'Hoàn thành', color: 'success', accent: '#10b981' },
  CANCELLED: { label: 'Đã huỷ', color: 'default', accent: '#94a3b8' },
}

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
  const canExecute = canPerform && isMine
  const due = isActive ? dueInfo(t.dueDate) : null

  return (
    <Card
      className="qc-task-card"
      style={{ borderTop: `3px solid ${meta.accent}` }}
    >
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <span
            style={{
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
              fontWeight: 700,
              fontSize: 13,
              color: '#0f172a',
              background: '#f1f5f9',
              padding: '2px 8px',
              borderRadius: 6,
            }}
          >
            {t.code}
          </span>
          <Tag color={meta.color}>{meta.label}</Tag>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7, marginBottom: 6 }}>
          <ShopOutlined style={{ color: '#0b4fd8', fontSize: 15, marginTop: 3, flexShrink: 0 }} />
          <div style={{ fontSize: 15, fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>
            {t.restaurantName ?? `Cơ sở #${t.restaurantId}`}
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 8 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11.5,
              fontWeight: 600,
              padding: '2px 7px',
              borderRadius: 6,
              background: t.inspectionType === 'SURPRISE' ? '#fff7ed' : '#eff6ff',
              color: t.inspectionType === 'SURPRISE' ? '#c2410c' : '#1d4ed8',
            }}
          >
            {t.inspectionType === 'SURPRISE' && <ThunderboltFilled style={{ fontSize: 11 }} />}
            {INSPECTION_KIND_LABEL[t.inspectionType]}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              fontSize: 11.5,
              color: '#475569',
              background: '#f8fafc',
              border: '1px solid #e2e8f0',
              padding: '2px 7px',
              borderRadius: 6,
            }}
          >
            {t.inspectionMode === 'REMOTE' ? <WifiOutlined /> : <EnvironmentOutlined />}
            {t.inspectionMode === 'REMOTE' ? 'Từ xa' : 'Tại nhà hàng'}
          </span>
          {due && (
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                fontSize: 11.5,
                fontWeight: 600,
                padding: '2px 7px',
                borderRadius: 6,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                color: DUE_TONE_STYLE[due.tone].color,
                background: DUE_TONE_STYLE[due.tone].background,
              }}
            >
              {t.dueDate ? `Hạn ${formatDate(t.dueDate)} · ${due.label}` : due.label}
            </span>
          )}
        </div>

        <div style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.45 }}>
          <FileTextOutlined style={{ marginRight: 5, color: '#94a3b8' }} />
          {t.topicNames.length > 0 ? t.topicNames.join(', ') : t.templateName || 'Mẫu kiểm tra tiêu chuẩn'}
        </div>

        {!isMine && (
          <div style={{ fontSize: 12.5, color: '#475569', marginTop: 4 }}>
            Người chấm: <b style={{ color: '#0f172a' }}>{t.inspectorName ?? '—'}</b>
          </div>
        )}

        <div
          style={{
            marginTop: 10,
            padding: '8px 10px',
            borderRadius: 8,
            background: '#f8fafc',
            border: '1px solid #f1f5f9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: 12,
          }}
        >
          {score != null ? (
            <>
              <span style={{ color: '#475569' }}>
                <CheckCircleFilled style={{ color: '#10b981', marginRight: 4 }} />
                <b>{t.passedCriteria}</b> đạt · <b style={{ color: t.failedCriteria > 0 ? '#dc2626' : '#64748b' }}>{t.failedCriteria}</b> lỗi
              </span>
              <span
                style={{
                  fontWeight: 700,
                  fontSize: 13,
                  color: Number(score) >= 85 ? '#059669' : Number(score) >= 70 ? '#d97706' : '#dc2626',
                }}
              >
                {Number(score).toFixed(1)}%
              </span>
            </>
          ) : (
            <>
              <span style={{ color: '#64748b' }}>
                {t.totalCriteria > 0 ? `Tiến độ: ${ratedCount}/${t.totalCriteria} tiêu chí` : `Ngày giao: ${formatDate(t.createdAt)}`}
              </span>
              <span style={{ color: '#64748b', fontSize: 11.5 }}>
                {t.submittedAt ? formatDate(t.submittedAt) : formatDate(t.createdAt)}
              </span>
            </>
          )}
        </div>
      </div>

      <Button
        block
        color={t.status === 'IN_PROGRESS' ? 'warning' : isActive && canExecute ? 'primary' : 'default'}
        fill={isActive && canExecute ? 'solid' : 'outline'}
        size="middle"
        style={{ marginTop: 12, borderRadius: 9, fontWeight: 600 }}
        onClick={() => navigate(`/qc/execute/${t.id}`)}
      >
        {t.status === 'IN_PROGRESS' && canExecute ? (
          'Tiếp tục chấm điểm'
        ) : t.status === 'ASSIGNED' && canExecute ? (
          t.inspectionMode === 'REMOTE' ? 'Bắt đầu kiểm tra (Từ xa)' : 'Bắt đầu kiểm tra (GPS)'
        ) : (
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            Xem chi tiết biên bản <RightOutlined style={{ fontSize: 11 }} />
          </span>
        )}
      </Button>
    </Card>
  )
}
