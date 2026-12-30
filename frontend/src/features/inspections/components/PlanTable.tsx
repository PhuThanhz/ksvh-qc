import { toSortParam } from '@/utils/table-sort'
import { Grid, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { COMPACT_TABLE_WIDTH } from '@/components/data-display/compactColumns'
import { ResponsiveTableCardList } from '@/components/data-display/ResponsiveTableCardList'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { PLAN_STAGE_META } from '../constants/status'
import { PlanActionButtons } from '@/features/inspections/components/PlanActionButtons'
import { PlanMobileCard } from '@/features/inspections/components/PlanMobileCard'
import { PlanProgressCell } from '@/features/inspections/components/PlanProgressCell'
import { PlanRestaurantMatches } from '@/features/inspections/components/PlanRestaurantMatches'
import type { PlanResponse, PlanStage } from '@/features/inspections/inspection.types'
import { useIsMobile } from '@/hooks/useIsMobile'
import { formatDate } from '@/utils/format-date'
import { PERMISSIONS, usePermission } from '@/permissions'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

interface Props {
  data?: PlanResponse[]
  loading?: boolean
  currentPage?: number
  pageSize?: number
  totalItems?: number
  onPageChange?: (page: number, pageSize: number, sort?: string) => void
  onView: (plan: PlanResponse) => void
  onEdit: (plan: PlanResponse) => void
  onSubmit: (plan: PlanResponse) => void
  onApprove: (plan: PlanResponse) => void
  onReject: (plan: PlanResponse) => void
  onDelete: (plan: PlanResponse) => void
  onOpenInspection?: (inspectionId: number) => void
}

export function PlanTable({
  data,
  loading,
  currentPage = 0,
  pageSize = 20,
  totalItems,
  onPageChange,
  onView,
  onEdit,
  onSubmit,
  onApprove,
  onReject,
  onDelete,
  onOpenInspection,
}: Props) {
  const { can } = usePermission()
  const isMobile = useIsMobile()
  const screens = Grid.useBreakpoint()
  const canCreate = can(PERMISSIONS.PLAN.CREATE)
  const canApprove = can(PERMISSIONS.PLAN.APPROVE)

  if (isMobile) {
    return (
      <ResponsiveTableCardList
        items={data ?? []}
        loading={loading}
        getKey={(p) => p.id}
        currentPage={currentPage}
        pageSize={pageSize}
        totalItems={totalItems}
        onPageChange={onPageChange}
        renderItem={(p) => (
          <PlanMobileCard
            plan={p}
            canCreate={canCreate}
            canApprove={canApprove}
            onView={onView}
            onEdit={onEdit}
            onSubmit={onSubmit}
            onApprove={onApprove}
            onReject={onReject}
            onDelete={onDelete}
            onOpenInspection={onOpenInspection}
          />
        )}
      />
    )
  }

  const columns: ColumnsType<PlanResponse> = [
    {
      title: '#',
      key: 'index',
      responsive: ['xl'],
      width: 52,
      align: 'center',
      render: (_, __, i) => currentPage * pageSize + i + 1,
    },
    {
      title: 'Kế hoạch',
      dataIndex: 'title',
      key: 'title',
      sorter: true,
      render: (t, r) => (
        <div>
          <button type="button" className="plan-title-btn cell-title-link" onClick={() => onView(r)}>{t}</button>
          {/* Cột bị ẩn ở màn hẹp thì chuyển xuống dòng phụ, bảng không phải cuộn ngang */}
          <div className="plan-cell-sub">
            {[
              r.planCode,
              !screens.xxl && (r.inspectionKind === 'SURPRISE' ? 'Đột xuất' : 'Định kỳ'),
              !screens.xl && `Hạn ${formatDate(r.endDate)}`,
              screens.xl && !screens.xxl && r.createdByName && `Tạo: ${r.createdByName}`,
            ].filter(Boolean).join(' · ')}
            {r.rejectionReason && <span className="plan-cell-sub__danger"> · Từ chối: {r.rejectionReason}</span>}
          </div>
          <PlanRestaurantMatches plan={r} onOpenInspection={onOpenInspection} />
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'stage',
      key: 'stage',
      sorter: true,
      width: screens.xl ? 195 : 186,
      render: (stage: PlanStage) => <StatusBadge status={stage} meta={PLAN_STAGE_META} />,
    },
    {
      title: 'Loại',
      dataIndex: 'inspectionKind',
      key: 'inspectionKind',
      sorter: true,
      responsive: ['xxl'],
      width: 104,
      render: (k?: string) => (
        <Tag color={k === 'SURPRISE' ? 'orange' : 'blue'}>{k === 'SURPRISE' ? 'Đột xuất' : 'Định kỳ'}</Tag>
      ),
    },
    {
      title: 'Hạn',
      key: 'endDate',
      sorter: true,
      responsive: ['xl'],
      width: 112,
      render: (_, r) => formatDate(r.endDate),
    },
    {
      title: 'Tiến độ',
      key: 'progress',
      sorter: true,
      width: screens.xl ? 160 : 130,
      render: (_, r) => <PlanProgressCell plan={r} />,
    },
    {
      title: 'Người tạo · duyệt',
      key: 'createdByName',
      sorter: true,
      responsive: ['xxl'],
      width: 170,
      render: (_, r) => (
        <div>
          <div>{r.createdByName || '—'}</div>
          {r.approvedByName && r.status !== 'PENDING_APPROVAL' && (
            <div className="plan-cell-sub">{r.status === 'REJECTED' ? 'Từ chối' : 'Duyệt'}: {r.approvedByName}</div>
          )}
        </div>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: screens.xl ? actionColumnWidth(4) : 190,
      // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
      align: 'center' as const,
      render: (_, r) => (
        <PlanActionButtons
          plan={r}
          canCreate={canCreate}
          canApprove={canApprove}
          onView={onView}
          onEdit={onEdit}
          onSubmit={onSubmit}
          onApprove={onApprove}
          onReject={onReject}
          onDelete={onDelete}
        />
      ),
    },
  ]

  return (
    <Table
      // Độ rộng cột cố định theo khai báo, không tính lại theo dữ liệu khi chuyển tab
      tableLayout="fixed"
      columns={columns}
      dataSource={data}
      rowKey="id"
      loading={loading}
      onChange={(pagination, _filters, sorter) => onPageChange?.(pagination.current ?? 1, pagination.pageSize ?? pageSize, toSortParam(sorter))}
      scroll={{ x: screens.xl ? 1000 : COMPACT_TABLE_WIDTH }}
      pagination={
        totalItems !== undefined
          ? {
              current: currentPage + 1,
              pageSize,
              total: totalItems,
              showSizeChanger: true,
              showTotal: (total) => `Tổng ${total} kế hoạch`,
            }
          : false
      }
      size="middle"
    />
  )
}
