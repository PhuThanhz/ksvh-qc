import { withClientSort } from '@/utils/table-sort'
import { EyeOutlined } from '@ant-design/icons'
import { DatePicker, Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import { useState } from 'react'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { ActionButton } from '@/components/data-display/TableActions'
import { TableCard } from '@/components/data-display/TableCard'
import { EmptyState } from '@/components/data-display/EmptyState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RiskCell, RiskCount, RiskImpact } from '@/features/inspections/components/risk-profile/RiskCells'
import { useEscalatedCriteria } from '@/features/inspections/hooks/useRiskProfile'
import type { EscalatedCriterionSummary } from '@/features/inspections/risk-profile.types'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatDate } from '@/utils/format-date'

export interface SystemEscalatedCriteriaTabProps {
  onSelectRestaurant: (restaurantId: number) => void
}

const EMPTY = 'Không có tiêu chí nào đang bị nâng mức'

export function SystemEscalatedCriteriaTab({ onSelectRestaurant }: SystemEscalatedCriteriaTabProps) {
  const isMobile = useIsMobile()
  const [asOfDate, setAsOfDate] = useState<string | undefined>(undefined)
  const { data, isLoading } = useEscalatedCriteria(asOfDate)

  const items = data ?? []

  const resetText = (r: EscalatedCriterionSummary) => (
    <RiskCell main={`Từ ${formatDate(r.expectedResetDate)}`} sub={r.cleanMonthsCount > 0 ? `Đã ${r.cleanMonthsCount} tháng không lỗi` : 'Nếu không lỗi nữa'} />
  )

  const columns: ColumnsType<EscalatedCriterionSummary> = [
    {
      title: 'Nhà hàng',
      key: 'restaurant',
      width: 210,
      render: (_, r) => <RiskCell main={r.restaurantName} sub={r.restaurantCode} />,
    },
    {
      title: 'Tiêu chí',
      key: 'criterion',
      render: (_, r) => <RiskCell main={r.criterionName} sub={`${r.criterionCode} · ${r.groupName || 'Dùng chung'}`} />,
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
      title: 'Về mức gốc',
      dataIndex: 'expectedResetDate',
      key: 'expectedResetDate',
      width: 164,
      render: (_, r) => resetText(r),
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
          tooltip="Xem hồ sơ của nhà hàng"
          onClick={() => onSelectRestaurant(r.restaurantId)}
        />
      ),
    },
  ]

  return (
    <TableCard>
      <div className="risk-head">
        <div className="risk-head__text">
          <div className="risk-head__title">Tiêu chí đang bị nâng mức ở các nhà hàng</div>
          <div className="risk-head__rule">Đã nâng thì giữ đến khi đủ số tháng liền không lỗi, kể cả khi các lần lỗi cũ không còn nằm trong kỳ đếm.</div>
        </div>
        <DatePicker
          aria-label="Xem tại ngày"
          value={asOfDate ? dayjs(asOfDate) : null}
          placeholder="Tính đến hôm nay"
          format="DD/MM/YYYY"
          onChange={(d) => setAsOfDate(d ? d.format('YYYY-MM-DD') : undefined)}
          className="risk-picker__date"
        />
      </div>

      {isMobile ? (
        isLoading ? (
          <LoadingState />
        ) : !items.length ? (
          <EmptyState description={EMPTY} />
        ) : (
          <div className="risk-cards">
            {items.map((r) => (
              <MobileRecordCard
                key={`${r.restaurantId}-${r.criterionId}`}
                code={<span className="code-tag--blue">{r.criterionCode}</span>}
                status={<RiskImpact base={r.baseImpact} effective={r.effectiveImpact} />}
                title={r.criterionName}
                subtitle={r.restaurantName}
                meta={[
                  { label: 'Lỗi trong kỳ', value: <RiskCount count={r.frequencyInPeriod} last={r.lastViolationDate} /> },
                  { label: 'Về mức gốc', value: resetText(r) },
                ]}
                onClick={() => onSelectRestaurant(r.restaurantId)}
              />
            ))}
          </div>
        )
      ) : (
        <Table
          rowKey={(r) => `${r.restaurantId}-${r.criterionId}`}
          dataSource={items}
          columns={withClientSort(columns, {
            restaurant: (r) => r.restaurantName,
            criterion: (r) => r.criterionName,
            impact: (r) => r.effectiveImpact,
          })}
          loading={isLoading}
          pagination={{ pageSize: 20, showSizeChanger: true, hideOnSinglePage: true }}
          size="middle"
          scroll={{ x: 920 }}
          locale={{ emptyText: <EmptyState description={EMPTY} /> }}
        />
      )}
    </TableCard>
  )
}
