import {
  CalendarOutlined,
  FireOutlined,
  RightOutlined,
  ShopOutlined,
} from '@ant-design/icons'
import { Tag } from 'antd-mobile'
import dayjs from 'dayjs'
import { useNavigate } from 'react-router'
import type { QcTabKey } from '@/app/router/MobileShell'
import { useSurpriseSuggestions } from '@/features/inspections/hooks/useVerificationAndSurprise'
import type { MyScheduleItem } from '@/features/inspections/inspection.types'

interface Props {
  schedule: MyScheduleItem[]
  canPerform: boolean
  onSwitchTab: (tab: QcTabKey) => void
}

export function QcOverviewSidePanel({ schedule, canPerform, onSwitchTab }: Props) {
  const navigate = useNavigate()
  const { data: suggestions = [] } = useSurpriseSuggestions()

  const today = dayjs().format('YYYY-MM-DD')
  const upcoming = [...schedule]
    .filter((s) => s.date >= today || s.inspectionStatus === 'ASSIGNED' || s.inspectionStatus === 'IN_PROGRESS')
    .slice(0, 5)
  const displaySchedule = upcoming.length > 0 ? upcoming : schedule.slice(-5).reverse()

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div className="qc-surface-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <span style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
            <CalendarOutlined style={{ color: '#0b4fd8', marginRight: 6 }} />
            Lịch công tác gần nhất
          </span>
          <button
            type="button"
            onClick={() => onSwitchTab('schedule')}
            style={{
              border: 'none',
              background: 'none',
              color: '#0b4fd8',
              fontSize: 12.5,
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 3,
            }}
          >
            Xem lịch tháng <RightOutlined style={{ fontSize: 10 }} />
          </button>
        </div>

        {displaySchedule.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {displaySchedule.map((it, idx) => {
              const d = dayjs(it.date)
              const isDone =
                it.inspectionStatus === 'COMPLETED' ||
                it.inspectionStatus === 'SUBMITTED' ||
                it.inspectionStatus === 'AWAITING_ACK'
              return (
                <div
                  key={`${it.assignmentId ?? 's'}-${it.inspectionId ?? idx}`}
                  onClick={() => {
                    if (it.inspectionId) navigate(`/qc/execute/${it.inspectionId}`)
                    else onSwitchTab('schedule')
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: '#f8fafc',
                    border: '1px solid #e2e8f0',
                    cursor: 'pointer',
                  }}
                >
                  <div
                    style={{
                      width: 42,
                      padding: '4px 2px',
                      borderRadius: 8,
                      background: '#ffffff',
                      border: '1px solid #e2e8f0',
                      textAlign: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#0f172a', lineHeight: 1.1 }}>{d.format('DD')}</div>
                    <div style={{ fontSize: 10, color: '#64748b' }}>T{d.format('MM')}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 13,
                        color: '#0f172a',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {it.restaurantName ?? `Cơ sở #${it.restaurantId}`}
                    </div>
                    <div style={{ fontSize: 11.5, color: '#64748b' }}>
                      {it.planCode || 'Phiếu kiểm tra'} · {isDone ? 'Đã chấm' : 'Sắp tới'}
                    </div>
                  </div>
                  <Tag color={isDone ? 'success' : 'primary'}>{isDone ? 'Xong' : 'Lịch'}</Tag>
                </div>
              )
            })}
          </div>
        ) : (
          <div style={{ fontSize: 12.5, color: '#64748b', textAlign: 'center', padding: '14px 0' }}>
            Chưa ghi nhận lịch công tác trong kỳ này.
          </div>
        )}
      </div>

      {canPerform && suggestions.length > 0 && (
        <div className="qc-surface-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <span style={{ fontWeight: 700, fontSize: 14.5, color: '#0f172a' }}>
              <FireOutlined style={{ color: '#dc2626', marginRight: 6 }} />
              Cơ sở rủi ro cao (Gợi ý đột xuất)
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {suggestions.slice(0, 4).map((s) => (
              <div
                key={s.restaurantId}
                style={{
                  padding: '8px 10px',
                  borderRadius: 10,
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      fontSize: 13,
                      color: '#0f172a',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    <ShopOutlined style={{ marginRight: 5, color: '#ea580c' }} />
                    {s.restaurantName}
                  </div>
                  <div style={{ fontSize: 11.5, color: '#9a3412', marginTop: 2 }}>
                    {s.openFindingCount} lỗi mở · {s.m4Count} M4 · {s.m3Count} M3
                  </div>
                </div>
                <Tag color="danger">Rủi ro {s.totalRiskScore}</Tag>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
