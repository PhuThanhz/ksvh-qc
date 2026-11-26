import { Flex, Table, Tag, Typography } from 'antd'
import React from 'react'
import { RiskLevelTag } from '@/components/data-display/RiskLevelTag'
import { TableActions } from '@/components/data-display/TableActions'
import { TableCard } from '@/components/data-display/TableCard'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'
import { ConfigStatusTag } from '@/features/criteria/components/ConfigStatusTag'
import type { RiskLevel, RiskLevelVersion } from '@/features/criteria/criteria.types'
import { PERMISSIONS } from '@/permissions'
import { formatDate } from '@/utils/format-date'

export interface RiskLevelCurrentTableProps {
  currentVersion?: RiskLevelVersion
  loading: boolean
  filteredLevels: readonly RiskLevel[]
  onViewLevel: (level: RiskLevel) => void
  onEditVersion?: (version: RiskLevelVersion) => void
}

const fmt = (n: number) => n.toLocaleString('vi-VN')

export const RiskLevelCurrentTable = React.memo(function RiskLevelCurrentTable({
  currentVersion,
  loading,
  filteredLevels,
  onViewLevel,
  onEditVersion,
}: RiskLevelCurrentTableProps) {
  return (
    <TableCard>
      {currentVersion && (
        <Flex
          justify="space-between"
          align="center"
          wrap="wrap"
          gap={8}
          style={{ borderBottom: '1px solid #eef2f6' }}
        >
          <Flex align="center" gap={8}>
            <Typography.Title level={5} style={{ margin: 0, fontSize: 15 }}>
              Bảng thang mức độ rủi ro & thời hạn khắc phục bắt buộc
            </Typography.Title>
            <ConfigStatusTag status={currentVersion.status} />
          </Flex>
          <Typography.Text type="secondary" style={{ fontSize: 12.5 }}>
            Áp dụng từ <b>{formatDate(currentVersion.effectiveFrom)}</b>
            {currentVersion.updatedByName ? ` · Cập nhật bởi ${currentVersion.updatedByName}` : ''}
          </Typography.Text>
        </Flex>
      )}
      <Table<RiskLevel>
        rowKey="code"
        size="middle"
        loading={loading}
        dataSource={[...filteredLevels]}
        pagination={false}
        scroll={{ x: 960 }}
        columns={[
          {
            title: '#',
            key: 'index',
            width: 56,
            align: 'center',
            render: (_, __, i) => i + 1,
          },
          {
            title: 'Mã mức',
            dataIndex: 'code',
            width: 110,
            render: (c: string, l) => (
              <span style={{ cursor: 'pointer' }} onClick={() => onViewLevel(l)}>
                <RiskLevelTag code={c} />
              </span>
            ),
          },
          {
            title: 'Tên mức rủi ro',
            dataIndex: 'name',
            width: 180,
            render: (name: string, l) => (
              <span className="cell-title-link" onClick={() => onViewLevel(l)}>
                {name}
              </span>
            ),
          },
          {
            title: 'Khoảng điểm vi phạm',
            key: 'range',
            width: 210,
            render: (_, l) => (
              <Typography.Text strong>
                {l.maxScore == null
                  ? `Từ ${fmt(l.minScore)} điểm trở lên`
                  : `Từ ${fmt(l.minScore)} đến dưới ${fmt(l.maxScore)} điểm`}
              </Typography.Text>
            ),
          },
          {
            title: 'Thời hạn khắc phục',
            dataIndex: 'remediationDays',
            width: 160,
            render: (d: number) => (
              <Tag color={d <= 1 ? 'error' : d <= 7 ? 'warning' : 'blue'} style={{ margin: 0 }}>
                {d === 0 ? 'Xử lý ngay' : `Trong vòng ${d} ngày`}
              </Tag>
            ),
          },
          {
            title: 'Hành động bắt buộc khi vi phạm',
            dataIndex: 'action',
            render: (a?: string | null) => a || <Typography.Text type="secondary">—</Typography.Text>,
          },
          {
            title: 'Thao tác',
            key: 'actions',
            width: actionColumnWidth(2),
            className: 'col-actions',
            align: 'center',
            render: (_, l) => (
              <TableActions
                onView={() => onViewLevel(l)}
                onEdit={currentVersion && onEditVersion ? () => onEditVersion(currentVersion) : undefined}
                editLabel="Chỉnh sửa thang phân loại"
                editAccess={PERMISSIONS.CRITERIA.MANAGE}
                recordName={`mức ${l.code} (${l.name})`}
              />
            ),
          },
        ]}
      />
    </TableCard>
  )
})
