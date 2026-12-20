import { ArrowRightOutlined, CheckCircleOutlined, EyeOutlined, RiseOutlined } from '@ant-design/icons'
import { Empty, Flex, Table, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ActionButton } from '@/components/data-display/TableActions'
import type { CriterionRiskProfileItem } from '@/features/inspections/risk-profile.types'
import { formatDate } from '@/utils/format-date'

export interface CriterionRiskTableProps {
  criteria: CriterionRiskProfileItem[]
  isLoading?: boolean
  resetPeriodMonths?: number
  onSelectCriterion: (criterion: CriterionRiskProfileItem) => void
}

const pillBase: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 4,
  padding: '2px 8px',
  borderRadius: 999,
  fontSize: 12,
  fontWeight: 600,
  lineHeight: '18px',
  whiteSpace: 'nowrap',
}

export function CriterionRiskTable({
  criteria,
  isLoading,
  resetPeriodMonths,
  onSelectCriterion,
}: CriterionRiskTableProps) {
  const columns: ColumnsType<CriterionRiskProfileItem> = [
    {
      title: 'Tiêu chí kiểm soát',
      dataIndex: 'criterionName',
      key: 'criterionName',
      render: (v, r) => (
        <div style={{ minWidth: 220 }}>
          <Flex align="center" gap={8} style={{ marginBottom: 2 }}>
            <span className="code-tag--blue" style={{ flexShrink: 0, whiteSpace: 'nowrap' }}>{r.criterionCode}</span>
            <span style={{ fontSize: 12, color: '#64748b' }}>{r.groupName || 'Dùng chung'}</span>
          </Flex>
          <div style={{ fontWeight: 500, color: '#0f172a', lineHeight: 1.4 }}>{v}</div>
        </div>
      ),
    },
    {
      title: 'Mức ảnh hưởng',
      key: 'impact',
      width: 175,
      render: (_, r) =>
        r.isEscalated ? (
          <Flex align="center" gap={6}>
            <span style={{ ...pillBase, background: '#f1f5f9', color: '#475569' }}>M{r.baseImpact}</span>
            <ArrowRightOutlined style={{ fontSize: 10, color: '#94a3b8' }} />
            <span style={{ ...pillBase, background: 'rgba(239, 68, 68, 0.12)', color: '#dc2626' }}>
              <RiseOutlined /> M{r.effectiveImpact}
            </span>
          </Flex>
        ) : (
          <span style={{ ...pillBase, background: 'rgba(16, 185, 129, 0.12)', color: '#059669' }}>
            M{r.effectiveImpact} · Cơ sở
          </span>
        ),
    },
    {
      title: 'Tần suất kỳ',
      dataIndex: 'frequencyInPeriod',
      key: 'frequencyInPeriod',
      width: 110,
      align: 'right',
      render: (v: number) =>
        v > 0 ? (
          <span style={{ fontWeight: 700, color: v >= 3 ? '#dc2626' : '#d97706', fontVariantNumeric: 'tabular-nums' }}>
            {v} lần
          </span>
        ) : (
          <span style={{ color: '#94a3b8' }}>0</span>
        ),
    },
    {
      title: 'Vi phạm gần nhất',
      dataIndex: 'lastViolationDate',
      key: 'lastViolationDate',
      width: 135,
      render: (v?: string) => (
        <span style={{ color: v ? '#334155' : '#94a3b8', fontVariantNumeric: 'tabular-nums' }}>
          {v ? formatDate(v) : '—'}
        </span>
      ),
    },
    {
      title: 'Hoàn nguyên mức gốc',
      key: 'reset',
      width: 185,
      render: (_, r) => {
        if (!r.isEscalated) {
          return (
            <span style={{ fontSize: 12.5, color: '#64748b', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <CheckCircleOutlined style={{ color: '#10b981' }} /> Ổn định
            </span>
          )
        }
        const totalMonths = resetPeriodMonths ?? 6
        return (
          <Tooltip title={`Đã qua ${r.cleanMonthsCount}/${totalMonths} tháng liên tục không vi phạm`}>
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: '#b45309', fontVariantNumeric: 'tabular-nums' }}>
                {formatDate(r.expectedResetDate)}
              </div>
              <div style={{ fontSize: 11.5, color: '#64748b' }}>
                {r.cleanMonthsCount}/{totalMonths} tháng sạch → về M{r.baseImpact}
              </div>
            </div>
          </Tooltip>
        )
      },
    },
    {
      title: 'Lỗi đang mở',
      dataIndex: 'openFindingsCount',
      key: 'openFindingsCount',
      width: 110,
      align: 'right',
      render: (v: number) =>
        v > 0 ? (
          <span style={{ ...pillBase, background: 'rgba(239, 68, 68, 0.1)', color: '#dc2626' }}>{v} lỗi</span>
        ) : (
          <span style={{ color: '#94a3b8' }}>0</span>
        ),
    },
    {
      title: '',
      key: 'actions',
      width: 60,
      align: 'center',
      render: (_, r) => (
        <ActionButton
          tone="view"
          icon={<EyeOutlined />}
          tooltip="Xem lịch sử các lần vi phạm"
          disabledReason={r.occurrences?.length ? undefined : 'Chưa có lần vi phạm nào'}
          onClick={() => onSelectCriterion(r)}
        />
      ),
    },
  ]

  return (
    <Table
      rowKey="criterionId"
      dataSource={criteria}
      columns={columns}
      loading={isLoading}
      pagination={{ pageSize: 15, showSizeChanger: true, hideOnSinglePage: true }}
      size="middle"
      scroll={{ x: 920 }}
      locale={{
        emptyText: (
          <Empty
            image={Empty.PRESENTED_IMAGE_SIMPLE}
            description="Chưa ghi nhận tiêu chí vi phạm nào phù hợp bộ lọc"
          />
        ),
      }}
    />
  )
}
