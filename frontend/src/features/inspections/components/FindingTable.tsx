import { toSortParam } from '@/utils/table-sort'
import { Table } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import dayjs from 'dayjs'
import { COMPACT_TABLE_WIDTH, toCompactColumns, type CompactTable } from '@/components/data-display/compactColumns'
import { handleTableRowClick } from '@/utils/table-row-click'
import { ClampText } from '@/components/data-display/ClampText'
import { ResponsiveTableCardList } from '@/components/data-display/ResponsiveTableCardList'
import { RiskLevelTag } from '@/components/data-display/RiskLevelTag'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { FINDING_STATUS_META } from '../constants/status'
import { FindingActionButtons } from '@/features/inspections/components/FindingActionButtons'
import type { FindingActionType } from '@/features/inspections/components/FindingActionModal'
import { FindingTableMobileCard } from '@/features/inspections/components/FindingTableMobileCard'
import type { FindingResponse, FindingStatus } from '@/features/inspections/inspection.types'
import { useIsCompactTable } from '@/hooks/useIsCompactTable'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatDate } from '@/utils/format-date'
import { PERMISSIONS, usePermission } from '@/permissions'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

const COMPACT: CompactTable<FindingResponse> = {
  main: 'criterionName',
  hide: ['idx', 'inspectorName', 'calculatedScore', 'deadlineDate'],
  sub: (f) => [f.riskLevelCode, f.deadlineDate && `Hạn ${formatDate(f.deadlineDate)}`].filter(Boolean).join(' · '),
  widths: { restaurantName: 200, status: 150 },
}

interface Props {
  data?: FindingResponse[]
  loading?: boolean
  currentPage?: number
  pageSize?: number
  totalItems?: number
  selectedRowKeys?: React.Key[]
  onSelectRowKeys?: (keys: React.Key[]) => void
  onPageChange?: (page: number, pageSize: number, sort?: string) => void
  onAction: (finding: FindingResponse, action: FindingActionType) => void
  onView?: (finding: FindingResponse) => void
}

export function FindingTable({
  data,
  loading,
  currentPage = 0,
  pageSize = 20,
  totalItems,
  selectedRowKeys,
  onSelectRowKeys,
  onPageChange,
  onAction,
  onView,
}: Props) {
  const { can } = usePermission()
  const isMobile = useIsMobile()
  const compact = useIsCompactTable()
  const canRespond = can(PERMISSIONS.FINDING.RESPOND)
  const canConclude = can(PERMISSIONS.FINDING.CONCLUDE_APPEAL)
  const canRemediate = can(PERMISSIONS.FINDING.REMEDIATE)
  const canVerify = can(PERMISSIONS.FINDING.VERIFY)

  if (isMobile) {
    return (
      <ResponsiveTableCardList
        items={data ?? []}
        loading={loading}
        getKey={(r) => r.id}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={onPageChange}
        renderItem={(r) => (
          <FindingTableMobileCard
            finding={r}
            canRespond={canRespond}
            canConclude={canConclude}
            canRemediate={canRemediate}
            canVerify={canVerify}
            onAction={onAction}
            onView={onView}
          />
        )}
      />
    )
  }

  const columns: ColumnsType<FindingResponse> = [
    {
      title: '#',
      key: 'idx',
      width: 50,
      align: 'center',
      render: (_, __, i) => currentPage * pageSize + i + 1,
    },
    {
      title: 'Nhà hàng & phiếu kiểm tra',
      key: 'restaurantName',
      sorter: true,
      width: 345,
      render: (_, r) => (
        <div>
          <div style={{ fontWeight: 550 }}>{r.restaurantName}</div>
          <span className="cell-sub cell-nowrap">{r.inspectionCode}</span>
        </div>
      ),
    },
    // Đứng trước các cột phụ để không bị cột "Thao tác" ghim phải che trên màn hình hẹp
    {
      title: 'Trạng thái',
      dataIndex: 'status',
      key: 'status',
      sorter: true,
      width: 160,
      render: (st: FindingStatus) => <StatusBadge status={st} meta={FINDING_STATUS_META} />,
    },
    {
      title: 'Tiêu chí vi phạm',
      key: 'criterionName',
      sorter: true,
      width: 400,
      render: (_, r) => (
        // Chỉ tên tiêu chí cho dễ đọc; mô tả lỗi, khiếu nại, biện pháp khắc phục xem ở trang chi tiết
        <ClampText text={r.criterionName} />
      ),
    },
    {
      title: 'Phụ trách',
      key: 'inspectorName',
      sorter: true,
      width: 345,
      render: (_, r) => (
        <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>
          <div>
            <span style={{ color: 'var(--app-text-secondary)' }}>KSVH: </span>
            <strong style={{ fontWeight: 550 }}>{r.inspectorName || '—'}</strong>
          </div>
          <div>
            <span style={{ color: 'var(--app-text-secondary)' }}>CHT: </span>
            <span>{r.storeManagerName || '—'}</span>
            {r.obmName && <span style={{ color: 'var(--app-text-secondary)' }}> · OBM: {r.obmName}</span>}
          </div>
        </div>
      ),
    },
    {
      title: 'Mức rủi ro',
      key: 'calculatedScore',
      sorter: true,
      width: 230,
      render: (_, r) => (
        <div>
          <RiskLevelTag code={r.riskLevelCode} name={r.riskLevelName} showName />
          <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 2 }}>
            {r.calculatedScore} điểm · {r.violationCount} lần
            {r.effectiveImpact != null && r.effectiveImpact > r.baseImpact && (
              <span className="plan-progress__warn"> · Nâng mức {r.baseImpact}→{r.effectiveImpact}</span>
            )}
          </div>
        </div>
      ),
    },
    {
      title: 'Hạn khắc phục',
      dataIndex: 'deadlineDate',
      key: 'deadlineDate',
      sorter: true,
      width: 155,
      render: (v, r) => {
        if (!v) return '—'
        const isOverdue =
          (r.status === 'OPEN' || r.status === 'CONFIRMED' || r.status === 'REMEDIATING') &&
          dayjs(v).isBefore(dayjs(), 'day')
        return (
          <div>
            <div>{formatDate(v)}</div>
            {isOverdue && (
              <div className="plan-progress__late">Quá hạn</div>
            )}
          </div>
        )
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: actionColumnWidth(3),
      // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
      align: 'center' as const,
      render: (_, r) => (
        <FindingActionButtons
          finding={r}
          canRespond={canRespond}
          canConclude={canConclude}
          canRemediate={canRemediate}
          canVerify={canVerify}
          onAction={onAction}
          onView={onView}
        />
      ),
    },
  ]

  return (
    <Table
      // Độ rộng cột cố định theo khai báo, không tính lại theo dữ liệu khi chuyển tab
      tableLayout="fixed"
      columns={compact ? toCompactColumns(columns, COMPACT) : columns}
      dataSource={data}
      rowKey="id"
      loading={loading}
      onChange={(pagination, _filters, sorter) => onPageChange?.(pagination.current ?? 1, pagination.pageSize ?? pageSize, toSortParam(sorter))}
      scroll={{ x: compact ? COMPACT_TABLE_WIDTH : 1875 }}
      rowSelection={
        onSelectRowKeys
          ? {
              selectedRowKeys,
              onChange: (keys) => onSelectRowKeys(keys),
            }
          : undefined
      }
      onRow={
        onView
          ? (record) => ({
              onClick: (e) => handleTableRowClick(e, () => onView(record)),
              style: { cursor: 'pointer' },
            })
          : undefined
      }
      pagination={
        totalItems !== undefined
          ? {
              current: currentPage + 1,
              pageSize,
              total: totalItems,
              showSizeChanger: true,
              showTotal: (total) => `Tổng ${total} lỗi`,
            }
          : false
      }
      size="middle"
    />
  )
}
