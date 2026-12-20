import { EyeOutlined } from '@ant-design/icons'
import { Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { ActionButton } from '@/components/data-display/TableActions'
import { EmptyState } from '@/components/data-display/EmptyState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RiskCell, RiskCount, RiskImpact, RiskStateCell } from '@/features/inspections/components/risk-profile/RiskCells'
import type { CriterionRiskProfileItem } from '@/features/inspections/risk-profile.types'
import { criterionRiskState, type EscalationRuleInfo } from '@/features/inspections/utils/criterion-risk-state'
import { useIsMobile } from '@/hooks/useIsMobile'
import { withClientSort } from '@/utils/table-sort'

export interface CriterionRiskTableProps {
  criteria: CriterionRiskProfileItem[]
  isLoading?: boolean
  rule: EscalationRuleInfo
  onSelectCriterion: (criterion: CriterionRiskProfileItem) => void
}

const EMPTY = 'Không có tiêu chí nào'
const STATE_ORDER = { CLEAR: 0, WATCH: 1, CAPPED: 2, NEAR: 3, ESCALATED: 4 } as const

/** Các tiêu chí nhà hàng từng bị lỗi: mức hiện tại, số lần lỗi và chuyện gì xảy ra tiếp theo. */
export function CriterionRiskTable({ criteria, isLoading, rule, onSelectCriterion }: CriterionRiskTableProps) {
  const isMobile = useIsMobile()

  if (isMobile) {
    if (isLoading) return <LoadingState />
    if (!criteria.length) return <EmptyState description={EMPTY} />
    return (
      <div className="risk-cards">
        {criteria.map((c) => (
          <MobileRecordCard
            key={c.criterionId}
            code={<span className="code-tag--blue">{c.criterionCode}</span>}
            status={<RiskImpact base={c.baseImpact} effective={c.effectiveImpact} />}
            title={c.criterionName}
            meta={[
              { label: 'Tình trạng', value: <RiskStateCell state={criterionRiskState(c, rule)} />, fullWidth: true },
              { label: 'Lỗi trong kỳ', value: <RiskCount count={c.frequencyInPeriod} last={c.lastViolationDate} /> },
              { label: 'Lỗi chưa xong', value: c.openFindingsCount },
            ]}
            onClick={c.occurrences.length ? () => onSelectCriterion(c) : undefined}
          />
        ))}
      </div>
    )
  }

  const columns: ColumnsType<CriterionRiskProfileItem> = [
    {
      title: 'Tiêu chí',
      dataIndex: 'criterionName',
      key: 'criterionName',
      render: (v: string, r) => <RiskCell main={v} sub={`${r.criterionCode} · ${r.groupName || 'Dùng chung'}`} />,
    },
    {
      title: 'Mức ảnh hưởng',
      key: 'impact',
      width: 150,
      render: (_, r) => <RiskImpact base={r.baseImpact} effective={r.effectiveImpact} />,
    },
    {
      title: 'Lỗi trong kỳ',
      dataIndex: 'frequencyInPeriod',
      key: 'frequencyInPeriod',
      width: 176,
      render: (v: number, r) => <RiskCount count={v} last={r.lastViolationDate} />,
    },
    {
      title: 'Tình trạng',
      key: 'state',
      width: 200,
      render: (_, r) => <RiskStateCell state={criterionRiskState(r, rule)} />,
    },
    {
      title: 'Lỗi chưa xong',
      dataIndex: 'openFindingsCount',
      key: 'openFindingsCount',
      width: 134,
      align: 'right',
      render: (v: number) => <span className={v > 0 ? 'risk-open' : 'risk-open risk-open--none'}>{v}</span>,
    },
    {
      title: '',
      key: 'actions',
      className: 'col-actions',
      width: 64,
      align: 'center',
      render: (_, r) => (
        <ActionButton
          tone="view"
          icon={<EyeOutlined />}
          tooltip="Xem từng lần lỗi"
          disabledReason={r.occurrences.length ? undefined : 'Chưa có lần lỗi nào'}
          onClick={() => onSelectCriterion(r)}
        />
      ),
    },
  ]

  return (
    <Table
      rowKey="criterionId"
      dataSource={criteria}
      columns={withClientSort(columns, {
        impact: (r) => r.effectiveImpact,
        state: (r) => STATE_ORDER[criterionRiskState(r, rule).status],
      })}
      loading={isLoading}
      pagination={{ pageSize: 15, showSizeChanger: true, hideOnSinglePage: true }}
      size="middle"
      scroll={{ x: 900 }}
      locale={{ emptyText: <EmptyState description={EMPTY} /> }}
    />
  )
}
