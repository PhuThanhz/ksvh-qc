import { DownOutlined, UpOutlined, WarningFilled } from '@ant-design/icons'
import { useState } from 'react'
import { useFindings } from '@/features/inspections/hooks/useInspectionData'

interface Props {
  restaurantId?: number
  currentInspectionId: number
}

const CLOSED_STATUSES = new Set(['CLOSED', 'DISMISSED'])
const HIGH_RISK = new Set(['M3', 'M4'])

/** Thanh cảnh báo lỗi tồn đọng kỳ trước tại nhà hàng (thu gọn 1 dòng kiểu Apple Banner). */
export function ExecutionPriorFindingsBanner({ restaurantId, currentInspectionId }: Props) {
  const [expanded, setExpanded] = useState(false)
  const { data } = useFindings(
    restaurantId ? { restaurantId, page: 0, size: 20 } : undefined,
  )

  const openItems = (data?.items ?? []).filter(
    (f) => f.inspectionId !== currentInspectionId && !CLOSED_STATUSES.has(f.status),
  )

  if (!restaurantId || openItems.length === 0) return null

  const highCount = openItems.filter((f) => f.riskLevelCode && HIGH_RISK.has(f.riskLevelCode)).length

  return (
    <div className="qc-prior-banner">
      <button
        type="button"
        className="qc-prior-banner__head"
        onClick={() => setExpanded((v) => !v)}
        aria-expanded={expanded}
      >
        <span className="qc-prior-banner__icon" aria-hidden="true">
          <WarningFilled />
        </span>
        <span className="qc-prior-banner__text">
          Cơ sở còn <strong>{openItems.length} lỗi tồn đọng</strong> kỳ trước
          {highCount > 0 ? ` (${highCount} lỗi M3/M4)` : ''}
        </span>
        <span className="qc-prior-banner__toggle">
          {expanded ? (
            <>
              Thu gọn <UpOutlined />
            </>
          ) : (
            <>
              Xem lưu ý <DownOutlined />
            </>
          )}
        </span>
      </button>

      {expanded && (
        <div className="qc-prior-banner__list">
          {openItems.slice(0, 6).map((f) => {
            const isHigh = Boolean(f.riskLevelCode && HIGH_RISK.has(f.riskLevelCode))
            return (
              <div key={f.id} className="qc-prior-row">
                <span className={isHigh ? 'qc-prior-row__risk qc-prior-row__risk--high' : 'qc-prior-row__risk'}>
                  {f.riskLevelCode || 'M1'}
                </span>
                <div className="qc-prior-row__info">
                  <div className="qc-prior-row__name">{f.criterionName}</div>
                  {f.description && <div className="qc-prior-row__desc">{f.description}</div>}
                </div>
              </div>
            )
          })}
          {openItems.length > 6 && (
            <div className="qc-prior-banner__more">và {openItems.length - 6} lỗi tồn đọng khác…</div>
          )}
        </div>
      )}
    </div>
  )
}
