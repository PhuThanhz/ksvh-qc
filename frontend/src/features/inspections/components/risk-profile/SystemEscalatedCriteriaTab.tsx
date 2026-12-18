import { ArrowRightOutlined, FireOutlined, RiseOutlined } from '@ant-design/icons'
import { DatePicker, Empty, Flex, Table, Tooltip } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import { useState } from 'react'
import { ActionButton } from '@/components/data-display/TableActions'
import { TableCard } from '@/components/data-display/TableCard'
import { useEscalatedCriteria } from '@/features/inspections/hooks/useRiskProfile'
import type { EscalatedCriterionSummary } from '@/features/inspections/risk-profile.types'
import { formatDate } from '@/utils/format-date'

export interface SystemEscalatedCriteriaTabProps {
  onSelectRestaurant: (restaurantId: number) => void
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

export function SystemEscalatedCriteriaTab({ onSelectRestaurant }: SystemEscalatedCriteriaTabProps) {
  const [asOfDate, setAsOfDate] = useState<string | undefined>(undefined)
  const { data, isLoading } = useEscalatedCriteria(asOfDate)

  const items = data ?? []

  const columns: ColumnsType<EscalatedCriterionSummary> = [
    {
      title: 'Cơ sở vận hành',
      key: 'restaurant',
      width: 220,
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 600, color: '#0f172a' }}>{r.restaurantName}</div>
          <div style={{ fontSize: 12, color: '#64748b' }}>
            {r.restaurantCode}
            {r.companyName ? ` · ${r.companyName}` : ''}
          </div>
        </div>
      ),
    },
    {
      title: 'Tiêu chí bị nâng mức',
      key: 'criterion',
      render: (_, r) => (
        <div style={{ minWidth: 220 }}>
          <Flex align="center" gap={8} style={{ marginBottom: 2 }}>
            <span className="code-tag--blue">{r.criterionCode}</span>
            <span style={{ fontSize: 12, color: '#64748b' }}>{r.groupName || 'Dùng chung'}</span>
          </Flex>
          <div style={{ fontWeight: 500, color: '#0f172a', lineHeight: 1.4 }}>{r.criterionName}</div>
        </div>
      ),
    },
    {
      title: 'Mức ảnh hưởng',
      key: 'impact',
      width: 155,
      render: (_, r) => (
        <Flex align="center" gap={6}>
          <span style={{ ...pillBase, background: '#f1f5f9', color: '#475569' }}>M{r.baseImpact}</span>
          <ArrowRightOutlined style={{ fontSize: 10, color: '#94a3b8' }} />
          <span style={{ ...pillBase, background: 'rgba(239, 68, 68, 0.12)', color: '#dc2626' }}>
            <RiseOutlined /> M{r.effectiveImpact}
          </span>
        </Flex>
      ),
    },
    {
      title: 'Tần suất kỳ',
      dataIndex: 'frequencyInPeriod',
      key: 'frequencyInPeriod',
      width: 105,
      align: 'right',
      render: (v: number) => (
        <span style={{ fontWeight: 700, color: '#dc2626', fontVariantNumeric: 'tabular-nums' }}>{v} lần</span>
      ),
    },
    {
      title: 'Lần lỗi gần nhất',
      dataIndex: 'lastViolationDate',
      key: 'lastViolationDate',
      width: 130,
      render: (v?: string) => (
        <span style={{ color: '#334155', fontVariantNumeric: 'tabular-nums' }}>{v ? formatDate(v) : '—'}</span>
      ),
    },
    {
      title: 'Dự kiến hạ mức',
      dataIndex: 'expectedResetDate',
      key: 'expectedResetDate',
      width: 165,
      render: (v?: string, r?: EscalatedCriterionSummary) => (
        <Tooltip title={`Đã qua ${r?.cleanMonthsCount ?? 0} tháng sạch liên tục không lỗi`}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 600, color: '#b45309', fontVariantNumeric: 'tabular-nums' }}>
              {formatDate(v)}
            </div>
            <div style={{ fontSize: 11.5, color: '#64748b' }}>
              {r?.cleanMonthsCount ?? 0} tháng sạch → về M{r?.baseImpact}
            </div>
          </div>
        </Tooltip>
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
          icon={<ArrowRightOutlined />}
          tooltip="Xem hồ sơ rủi ro nhà hàng"
          onClick={() => onSelectRestaurant(r.restaurantId)}
        />
      ),
    },
  ]

  return (
    <Flex vertical gap={16}>
      <TableCard>
        <Flex
          wrap="wrap"
          justify="space-between"
          align="center"
          gap={12}
          style={{ padding: '14px 20px', borderBottom: '1px solid rgba(15, 23, 42, 0.06)' }}
        >
          <div>
            <div style={{ fontSize: 15, fontWeight: 600, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
              <FireOutlined style={{ color: '#ef4444' }} />
              <span>Điểm nóng nâng mức rủi ro toàn hệ thống</span>
            </div>
            <div style={{ fontSize: 12.5, color: '#64748b', marginTop: 2 }}>
              Đang có <strong>{items.length}</strong> tiêu chí bị nâng bậc do tái phạm tại các cơ sở
            </div>
          </div>

          <DatePicker
            value={asOfDate ? dayjs(asOfDate) : null}
            placeholder="Tính đến hôm nay"
            format="DD/MM/YYYY"
            onChange={(d) => setAsOfDate(d ? d.format('YYYY-MM-DD') : undefined)}
            style={{ width: 170 }}
          />
        </Flex>

        <Table
          rowKey={(r) => `${r.restaurantId}-${r.criterionId}`}
          dataSource={items}
          columns={columns}
          loading={isLoading}
          pagination={{ pageSize: 20, showSizeChanger: true, hideOnSinglePage: true }}
          size="middle"
          scroll={{ x: 960 }}
          locale={{
            emptyText: (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Toàn hệ thống hiện chưa có tiêu chí nào bị nâng mức rủi ro"
              />
            ),
          }}
        />
      </TableCard>
    </Flex>
  )
}
