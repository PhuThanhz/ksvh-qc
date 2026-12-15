import { RightOutlined } from '@ant-design/icons'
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
      <div className="qc-widget">
        <div className="qc-card__top" style={{ alignItems: 'center' }}>
          <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>Lịch sắp tới</span>
          <button type="button" className="qc-text-btn" onClick={() => onSwitchTab('schedule')}>
            Xem lịch tháng
          </button>
        </div>

        {displaySchedule.length > 0 ? (
          <div className="qc-list">
            {displaySchedule.map((it, idx) => {
              const d = dayjs(it.date)
              const isDone =
                it.inspectionStatus === 'COMPLETED' ||
                it.inspectionStatus === 'SUBMITTED' ||
                it.inspectionStatus === 'AWAITING_ACK'
              return (
                <button
                  type="button"
                  key={`${it.assignmentId ?? 's'}-${it.inspectionId ?? idx}`}
                  className="qc-list__row qc-list__row--button"
                  onClick={() => {
                    if (it.inspectionId) navigate(`/qc/execute/${it.inspectionId}`)
                    else onSwitchTab('schedule')
                  }}
                >
                  <div className="qc-list__date">
                    <div className="qc-list__dow">Th {d.format('M')}</div>
                    <div className="qc-list__day">{d.format('D')}</div>
                  </div>
                  <div className="qc-list__body">
                    <div className="qc-list__title">{it.restaurantName ?? `Cơ sở #${it.restaurantId}`}</div>
                    <div className="qc-card__meta" style={{ marginTop: 1 }}>
                      {it.planCode || 'Phiếu kiểm tra'}
                    </div>
                  </div>
                  <span className={`qc-status qc-tone--${isDone ? 'green' : 'blue'}`}>{isDone ? 'Đã chấm' : 'Sắp tới'}</span>
                  <RightOutlined className="qc-list__chevron" />
                </button>
              )
            })}
          </div>
        ) : (
          <div className="qc-card__meta" style={{ textAlign: 'center', padding: '14px 0' }}>
            Chưa ghi nhận lịch công tác trong kỳ này.
          </div>
        )}
      </div>

      {canPerform && suggestions.length > 0 && (
        <div className="qc-widget">
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.2 }}>Cơ sở rủi ro cao</div>
          <div className="qc-list">
            {suggestions.slice(0, 4).map((s) => (
              <div key={s.restaurantId} className="qc-list__row">
                <div className="qc-list__body">
                  <div className="qc-list__title">{s.restaurantName}</div>
                  <div className="qc-card__meta" style={{ marginTop: 1 }}>
                    {s.openFindingCount} lỗi mở · {s.m4Count} M4 · {s.m3Count} M3
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="qc-card__score qc-tone--red">{s.totalRiskScore}</div>
                  <div className="qc-stats__label">điểm rủi ro</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
