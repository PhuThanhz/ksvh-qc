import { RightOutlined } from '@ant-design/icons'
import { lazy, Suspense, useState } from 'react'
import { FINDING_STATUS_META } from '@/features/inspections/constants/status'
import { usePriorFindings } from '@/features/inspections/hooks/useInspectionData'
import { getFindingDue } from './findingDue'

const FindingDetailModal = lazy(() => import('../FindingDetailModal').then((m) => ({ default: m.FindingDetailModal })))

interface Props {
  inspectionId: number
  /** Mở sẵn danh sách (trang đọc biên bản); màn chấm để gập cho gọn. */
  defaultExpanded?: boolean
}

const HIGH_RISK = new Set(['M3', 'M4'])
const PREVIEW_COUNT = 3

/** Lỗi chưa xử lý xong từ các lần kiểm tra khác của nhà hàng (máy chủ xếp nặng nhất trước); bấm một dòng để xem chi tiết lỗi. */
export function ExecutionPriorFindingsBanner({ inspectionId, defaultExpanded = false }: Props) {
  const [expanded, setExpanded] = useState(defaultExpanded)
  const [showAll, setShowAll] = useState(false)
  const [detailsId, setDetailsId] = useState<number>()
  const { data: openItems = [] } = usePriorFindings(inspectionId)
  if (openItems.length === 0) return null

  const shown = showAll ? openItems : openItems.slice(0, PREVIEW_COUNT)
  const highCount = openItems.filter((f) => HIGH_RISK.has(f.riskLevelCode)).length

  return (
    <section className="ios-card ios-prior">
      <button type="button" className="ios-prior__head" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
        <span className="ios-prior__title">Lỗi tồn đọng kỳ trước</span>
        {highCount > 0 && <span className="qc-status qc-tone--red">{highCount} lỗi rủi ro cao</span>}
        <span className="ios-prior__count">{openItems.length}</span>
        <RightOutlined className={expanded ? 'ios-prior__chevron ios-prior__chevron--open' : 'ios-prior__chevron'} aria-hidden="true" />
      </button>

      {expanded && (
        <div className="ios-prior__list">
          {shown.map((f) => {
            const due = getFindingDue(f)
            return (
              <button key={f.id} type="button" className="ios-prior-row" onClick={() => setDetailsId(f.id)}>
                <span className="ios-prior-row__name">{f.criterionName}</span>
                <span className="ios-prior-row__meta">
                  <span className={HIGH_RISK.has(f.riskLevelCode) ? 'ios-prior-row__high' : undefined}>Mức {f.riskLevelCode}</span>
                  {' · '}{FINDING_STATUS_META[f.status]?.label ?? f.status}
                  {due && <>{' · '}<span className={due.tone === 'red' ? 'ios-prior-row__high' : undefined}>{due.label}</span></>}
                </span>
              </button>
            )
          })}
          {openItems.length > PREVIEW_COUNT && (
            <button type="button" className="ios-prior__more" onClick={() => setShowAll((v) => !v)}>
              {showAll ? 'Thu gọn' : `Xem thêm ${openItems.length - PREVIEW_COUNT} lỗi`}
            </button>
          )}
        </div>
      )}
      {detailsId && (
        <Suspense fallback={null}>
          <FindingDetailModal open findingId={detailsId} onClose={() => setDetailsId(undefined)} />
        </Suspense>
      )}
    </section>
  )
}
