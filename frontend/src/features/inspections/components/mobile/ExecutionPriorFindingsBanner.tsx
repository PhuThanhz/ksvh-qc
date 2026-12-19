import { RightOutlined, WarningFilled } from '@ant-design/icons'
import { useState } from 'react'
import { useFindings } from '@/features/inspections/hooks/useInspectionData'

interface Props {
  restaurantId?: number
  currentInspectionId: number
}

const CLOSED_STATUSES = new Set(['CLOSED', 'DISMISSED'])
const HIGH_RISK = new Set(['M3', 'M4'])

/** Thanh cảnh báo lỗi tồn đọng kỳ trước tại nhà hàng (một dòng, bấm để mở danh sách). */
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
    <div className="ios-card">
      <button type="button" className="ios-prior__head" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
        <WarningFilled className="ios-prior__icon" aria-hidden="true" />
        <span className="ios-prior__text">
          <strong>{openItems.length} lỗi tồn đọng</strong> kỳ trước{highCount > 0 ? ` · ${highCount} lỗi M3/M4` : ''}
        </span>
        <RightOutlined className={expanded ? 'ios-prior__chevron ios-prior__chevron--open' : 'ios-prior__chevron'} aria-hidden="true" />
      </button>

      {expanded && (
        <div className="ios-prior__list">
          {openItems.slice(0, 6).map((f) => {
            const isHigh = Boolean(f.riskLevelCode && HIGH_RISK.has(f.riskLevelCode))
            return (
              <div key={f.id} className="ios-prior-row">
                <span className={isHigh ? 'ios-prior-row__risk ios-prior-row__risk--high' : 'ios-prior-row__risk'}>
                  {f.riskLevelCode || 'M1'}
                </span>
                <div className="ios-prior-row__info">
                  <div className="ios-prior-row__name">{f.criterionName}</div>
                  {f.description && <div className="ios-prior-row__desc">{f.description}</div>}
                </div>
              </div>
            )
          })}
          {openItems.length > 6 && (
            <div className="ios-prior__more">và {openItems.length - 6} lỗi tồn đọng khác…</div>
          )}
        </div>
      )}
    </div>
  )
}
