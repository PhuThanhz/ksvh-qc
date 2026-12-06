import { Tag } from 'antd'
import dayjs from 'dayjs'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { RiskLevelTag } from '@/components/data-display/RiskLevelTag'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { FindingActionButtons } from '@/features/inspections/components/FindingActionButtons'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import { FINDING_STATUS_META } from '@/features/inspections/constants/status'
import type { FindingResponse } from '@/features/inspections/inspection.types'
import { formatDate } from '@/utils/format-date'

interface FindingTableMobileCardProps {
  finding: FindingResponse
  canRespond: boolean
  canConclude: boolean
  canRemediate: boolean
  canVerify: boolean
  onAction: (finding: FindingResponse, action: FindingActionType) => void
  onView?: (finding: FindingResponse) => void
}

export function FindingTableMobileCard({
  finding: r,
  canRespond,
  canConclude,
  canRemediate,
  canVerify,
  onAction,
  onView,
}: FindingTableMobileCardProps) {
  const isOverdue =
    Boolean(r.deadlineDate) &&
    (r.status === 'OPEN' || r.status === 'CONFIRMED' || r.status === 'REMEDIATING') &&
    dayjs(r.deadlineDate).isBefore(dayjs(), 'day')

  return (
    <MobileRecordCard
      code={<span className="code-tag--blue">{r.inspectionCode}</span>}
      status={<StatusBadge status={r.status} meta={FINDING_STATUS_META} />}
      title={r.criterionName}
      subtitle={`${r.restaurantName}${r.description ? ` · ${r.description}` : ''}`}
      onClick={onView ? () => onView(r) : undefined}
      meta={[
        {
          label: 'Mức rủi ro',
          value: (
            <span style={{ display: 'inline-flex', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <RiskLevelTag code={r.riskLevelCode} name={r.riskLevelName} showName />
              <span style={{ fontSize: 12, color: '#64748b', whiteSpace: 'nowrap' }}>
                {r.calculatedScore} đ ({r.violationCount} lần)
              </span>
            </span>
          ),
        },
        {
          label: 'Hạn khắc phục',
          value: r.deadlineDate ? (
            <span>
              {formatDate(r.deadlineDate)}{' '}
              {isOverdue && (
                <Tag color="error" style={{ margin: 0, fontSize: 10 }}>
                  Quá hạn
                </Tag>
              )}
            </span>
          ) : (
            '—'
          ),
        },
      ]}
      actions={
        <FindingActionButtons
          finding={r}
          canRespond={canRespond}
          canConclude={canConclude}
          canRemediate={canRemediate}
          canVerify={canVerify}
          onAction={onAction}
          onView={onView}
        />
      }
    />
  )
}
