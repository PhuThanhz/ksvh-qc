import { toSortParam } from '@/utils/table-sort'
import { CloseCircleOutlined } from '@ant-design/icons'
import { Grid, Table, Tag } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { ResponsiveTableCardList } from '@/components/data-display/ResponsiveTableCardList'
import { COMPACT_TABLE_WIDTH } from '@/components/data-display/compactColumns'
import { StatusBadge } from '@/components/data-display/StatusBadge'
import { ActionButton, TableActions } from '@/components/data-display/TableActions'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'
import { InspectionDateCell, InspectionGradeCell, InspectionResultCell } from '@/features/inspections/components/InspectionCells'
import { InspectionMobileCard } from '@/features/inspections/components/InspectionMobileCard'
import { INSPECTION_STATUS_META } from '@/features/inspections/constants/status'
import { INSPECTION_KIND_COLOR, INSPECTION_KIND_LABEL, INSPECTION_MODE_LABEL, type InspectionResponse } from '@/features/inspections/inspection.types'
import { useIsMobile } from '@/hooks/useIsMobile'
import { PERMISSIONS, usePermission } from '@/permissions'

interface Props {
  data?: InspectionResponse[]
  loading?: boolean
  currentPage?: number
  pageSize?: number
  totalItems?: number
  onPageChange?: (page: number, pageSize: number, sort?: string) => void
  onView: (ins: InspectionResponse) => void
  onCancel: (ins: InspectionResponse) => void
}

export function InspectionTable({ data, loading, currentPage = 0, pageSize = 20, totalItems, onPageChange, onView, onCancel }: Props) {
  const { can } = usePermission()
  const isMobile = useIsMobile()
  const screens = Grid.useBreakpoint()
  const canCancel = can(PERMISSIONS.INSPECTION.CANCEL)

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
          <InspectionMobileCard inspection={r} canCancel={canCancel} onView={onView} onCancel={onCancel} />
        )}
      />
    )
  }

  const columns: ColumnsType<InspectionResponse> = [
    {
      title: '#',
      key: 'index',
      responsive: ['xxl'],
      width: 52,
      align: 'center',
      render: (_, __, i) => currentPage * pageSize + i + 1,
    },
    {
      title: 'Nhà hàng',
      key: 'restaurantName',
      sorter: true,
      render: (_, r) => (
        <div>
          <button type="button" className="plan-title-btn cell-title-link" onClick={() => onView(r)}>{r.restaurantName || r.code}</button>
          {/* Cột bị ẩn ở màn hẹp thì chuyển xuống dòng phụ, bảng không phải cuộn ngang */}
          <div className="plan-cell-sub">
            {[r.code, !screens.xl && INSPECTION_KIND_LABEL[r.inspectionType], !screens.xl && r.inspectorName].filter(Boolean).join(' · ')}
          </div>
        </div>
      ),
    },
    {
      title: 'Loại',
      key: 'inspectionType',
      sorter: true,
      responsive: ['xl'],
      width: 112,
      render: (_, r) => (
        <Tag color={INSPECTION_KIND_COLOR[r.inspectionType]} style={{ margin: 0 }}>{INSPECTION_KIND_LABEL[r.inspectionType]}</Tag>
      ),
    },
    {
      title: 'Mẫu phiếu / Chuyên đề',
      key: 'templateName',
      sorter: true,
      responsive: ['xxl'],
      width: 230,
      render: (_, r) => (
        <div>
          <div>{r.templateName ?? (r.topicNames.join(', ') || 'Theo chuyên đề')}</div>
          <div className="plan-cell-sub">{INSPECTION_MODE_LABEL[r.inspectionMode]}</div>
        </div>
      ),
    },
    {
      title: 'Trạng thái',
      key: 'status',
      sorter: true,
      width: screens.xl ? 200 : 190,
      render: (_, r) => (
        <>
          <StatusBadge status={r.status} meta={INSPECTION_STATUS_META} />
          {!screens.xl && <div style={{ marginTop: 4 }}><InspectionDateCell inspection={r} compact /></div>}
        </>
      ),
    },
    {
      title: 'Chuyên viên',
      key: 'inspectorName',
      sorter: true,
      responsive: ['xl'],
      width: 160,
      render: (_, r) => r.inspectorName || '—',
    },
    { title: 'Ngày', key: 'date', sorter: true, responsive: ['xl'], width: 150, render: (_, r) => <InspectionDateCell inspection={r} /> },
    { title: 'Điểm', key: 'score', sorter: true, width: 150, render: (_, r) => <InspectionResultCell inspection={r} /> },
    { title: 'Hạng', key: 'grade', sorter: true, width: 98, render: (_, r) => <InspectionGradeCell inspection={r} /> },
    {
      title: 'Thao tác',
      key: 'actions',
      width: actionColumnWidth(2),
      // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
      align: 'center' as const,
      render: (_, r) => (
        <TableActions
          recordName={r.code}
          onView={() => onView(r)}
          viewLabel="Xem phiếu kiểm tra"
          extra={
            (r.status === 'ASSIGNED' || r.status === 'IN_PROGRESS') && canCancel ? (
              <ActionButton
                tone="delete"
                icon={<CloseCircleOutlined />}
                tooltip="Huỷ đợt kiểm tra"
                ariaLabel={`Huỷ đợt kiểm tra ${r.code}`}
                onClick={() => onCancel(r)}
              />
            ) : null
          }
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
      scroll={{ x: screens.xl ? 1330 : COMPACT_TABLE_WIDTH }}
      pagination={
        totalItems !== undefined
          ? {
              current: currentPage + 1,
              pageSize,
              total: totalItems,
              showSizeChanger: true,
              showTotal: (total) => `Tổng ${total} phiếu`,
            }
          : false
      }
      size="middle"
    />
  )
}
