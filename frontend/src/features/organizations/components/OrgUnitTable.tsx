import { EnvironmentOutlined } from '@ant-design/icons'
import { Flex, Grid, Tooltip, Typography } from 'antd'
import { ClampText } from '@/components/data-display/ClampText'
import { COMPACT_TABLE_WIDTH } from '@/components/data-display/compactColumns'
import { DataTable, type DataTableProps } from '@/components/data-display/DataTable'
import { MobileRecordCard } from '@/components/data-display/MobileRecordCard'
import { TableActions } from '@/components/data-display/TableActions'
import { ActiveBadge } from '@/features/organizations/components/ActiveBadge'
import { EscalationCell } from '@/features/organizations/components/EscalationCell'
import { OrgUnitTypeTag } from '@/features/organizations/components/OrgUnitTypeTag'
import {
  ORG_UNIT_TYPE_LABEL,
  hasEscalationOverride,
  type OrgUnit,
  type OrgUnitType,
} from '@/features/organizations/organizations.types'
import { PERMISSIONS } from '@/permissions'
import { formatDateTime } from '@/utils/format-date'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'

type OrgUnitTableProps = Omit<DataTableProps<OrgUnit>, 'columns' | 'rowKey'> & {
  onView: (unit: OrgUnit) => void
  onEdit: (unit: OrgUnit) => void
  onDelete: (unit: OrgUnit) => void
  onFilterType?: (type: OrgUnitType) => void
}

/** Bán kính check-in, bấm để mở Google Maps (toạ độ đầy đủ ở chi tiết). Phòng ban không check-in. */
function CheckinLocation({ unit }: { unit: OrgUnit }) {
  if (unit.unitType === 'DEPARTMENT') return <span className="cell-sub">Không áp dụng</span>
  if (unit.latitude === null || unit.longitude === null) return <span className="cell-sub">Chưa có vị trí</span>
  return (
    <Typography.Link
      href={`https://www.google.com/maps?q=${unit.latitude},${unit.longitude}`}
      target="_blank"
      rel="noopener noreferrer"
      className="cell-nowrap cell-num"
      title="Mở Google Maps"
    >
      <EnvironmentOutlined style={{ marginRight: 4 }} />
      {`Trong ${unit.checkinRadiusM ?? '?'} m`}
    </Typography.Link>
  )
}

/** Nhà hàng và phòng ban chung một bảng. Quy tắc nâng mức xem ở chi tiết; nhà hàng có quy tắc riêng được đánh dấu. */
export function OrgUnitTable({ onView, onEdit, onDelete, onFilterType, ...props }: OrgUnitTableProps) {
  const screens = Grid.useBreakpoint()
  const columns = [
    {
      title: 'Mã',
      dataIndex: 'code',
      key: 'code',
      sorter: true,
      width: 130,
      // iPad: mã chuyển xuống dòng phụ dưới tên
      responsive: ['xl' as const],
      render: (code: string) => <span className="cell-nowrap">{code}</span>,
    },
    {
      title: 'Nhà hàng / Phòng ban',
      dataIndex: 'name',
      key: 'name',
      sorter: true,
      render: (name: string, row: OrgUnit) => (
        <Flex vertical >
          <span className="cell-title-link" onClick={() => onView(row)} title="Nhấp để xem chi tiết">{name}</span>
          <Typography.Text type="secondary" ellipsis={{ tooltip: row.address ?? undefined }}>
            {[!screens.xl && row.code, row.address].filter(Boolean).join(' · ')}
          </Typography.Text>
        </Flex>
      ),
    },
    {
      title: 'Loại',
      dataIndex: 'unitType',
      key: 'unitType',
      sorter: true,
      width: screens.xl ? 125 : 115,
      render: (t: OrgUnitType, row: OrgUnit) => (
        <Flex vertical gap={2} align="flex-start">
          <Tooltip title={onFilterType ? `Nhấp để lọc riêng ${ORG_UNIT_TYPE_LABEL[t].toLowerCase()}` : undefined}>
            <OrgUnitTypeTag type={t} onClick={onFilterType ? () => onFilterType(t) : undefined} />
          </Tooltip>
          {t === 'RESTAURANT' && hasEscalationOverride(row) && <span className="cell-sub">Quy tắc riêng</span>}
        </Flex>
      ),
    },
    // Tên công ty dài: xuống tối đa 2 dòng theo từ (không bẻ từng chữ), rê chuột xem đủ.
    // Không dùng `ellipsis` của antd (nó chuyển cả bảng sang table-layout: fixed, bóp cột không khai báo độ rộng).
    {
      title: 'Công ty',
      dataIndex: 'companyName',
      key: 'companyName',
      sorter: true,
      // iPad: nhường chỗ cho vị trí và trạng thái, công ty xem ở chi tiết
      responsive: ['xl' as const],
      width: 300,
      render: (v: string) => <ClampText text={v} minWidth={145} />,
    },
    { title: 'Vị trí check-in', key: 'checkinRadiusM', sorter: true, width: screens.xl ? 165 : 145, render: (_: unknown, row: OrgUnit) => <CheckinLocation unit={row} /> },
    { title: 'Trạng thái', dataIndex: 'active', key: 'active', sorter: true, width: 155, render: (active: boolean) => <ActiveBadge active={active} /> },
    { title: 'Cập nhật lần cuối', dataIndex: 'updatedAt', key: 'updatedAt', sorter: true, responsive: ['xl' as const], width: 185, render: formatDateTime },
    {
      title: 'Thao tác',
      key: 'actions',
      width: actionColumnWidth(3),
      // Ghim mép phải bằng CSS sticky (.col-actions), không làm đổi bố cục các cột khác.
      className: 'col-actions',
      align: 'center' as const,
      render: (_: unknown, row: OrgUnit) => (
        <TableActions
          onView={() => onView(row)}
          onEdit={() => onEdit(row)}
          editAccess={PERMISSIONS.ORGANIZATION.MANAGE}
          onDelete={() => onDelete(row)}
          deleteAccess={PERMISSIONS.ORGANIZATION.MANAGE}
          recordName={row.name}
        />
      ),
    },
  ]

  return (
    <DataTable<OrgUnit>
      {...props}
      rowKey="id"
      mobileRender={(row) => (
        <MobileRecordCard
          code={<span className="code-tag--blue">{row.code}</span>}
          status={<ActiveBadge active={row.active} />}
          title={row.name}
          subtitle={row.address || undefined}
          onClick={() => onView(row)}
          meta={[
            { label: 'Loại', value: <OrgUnitTypeTag type={row.unitType} /> },
            { label: 'Công ty', value: row.companyName },
            { label: 'Cập nhật lần cuối', value: formatDateTime(row.updatedAt) },
            ...(row.unitType === 'RESTAURANT'
              ? [
                  {
                    label: 'Bán kính GPS',
                    value: row.checkinRadiusM ? `${row.checkinRadiusM} m` : 'Chưa cấu hình',
                  },
                  { label: 'Ngưỡng nâng mức', value: <EscalationCell unit={row} compact /> },
                ]
              : []),
          ]}
          actions={
            <TableActions
              onView={() => onView(row)}
              onEdit={() => onEdit(row)}
              editAccess={PERMISSIONS.ORGANIZATION.MANAGE}
              onDelete={() => onDelete(row)}
              deleteAccess={PERMISSIONS.ORGANIZATION.MANAGE}
              recordName={row.name}
            />
          }
        />
      )}
      // Nhà hàng dùng ngưỡng nâng mức riêng: vạch cam ở mép trái dòng để dễ nhận ra khi lướt bảng
      rowClassName={(u: OrgUnit) => (u.unitType === 'RESTAURANT' && hasEscalationOverride(u) ? 'row--custom-escalation' : '')}
      scroll={{ x: screens.xl ? 1480 : COMPACT_TABLE_WIDTH }}
      columns={columns}
    />
  )
}
