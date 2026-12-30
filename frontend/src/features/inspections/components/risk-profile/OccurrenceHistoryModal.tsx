import { SheetModal } from '@/components/feedback/SheetModal'
import type { CriterionRiskProfileItem } from '@/features/inspections/risk-profile.types'
import { formatDate } from '@/utils/format-date'

const SOURCE_LABEL: Record<string, string> = {
  CONFIRMED: 'Cửa hàng xác nhận lỗi',
  APPEAL_UPHELD: 'Khiếu nại không được chấp nhận',
  VERIFY_FAILED: 'Khắc phục chưa đạt',
  OVERDUE: 'Quá hạn khắc phục',
}

export interface OccurrenceHistoryModalProps {
  criterion?: CriterionRiskProfileItem
  onClose: () => void
}

/** Từng lần lỗi đã được tính của một tiêu chí. */
export function OccurrenceHistoryModal({ criterion, onClose }: OccurrenceHistoryModalProps) {
  return (
    <SheetModal open={!!criterion} title="Các lần lỗi đã tính" onCancel={onClose} footer={null} width={520}>
      {criterion && (
        <div className="risk-history">
          <h3>{criterion.criterionName}</h3>
          <p>{criterion.criterionCode} · {criterion.occurrences.length} lần</p>
          <ol>
            {criterion.occurrences.map((o, i) => (
              <li key={`${o.occurredAt}-${o.source}-${i}`}>
                <b>{formatDate(o.occurredAt)}</b>
                <span>{SOURCE_LABEL[o.source] ?? o.source}</span>
                {o.findingId && <small>Lỗi #{o.findingId}</small>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </SheetModal>
  )
}
