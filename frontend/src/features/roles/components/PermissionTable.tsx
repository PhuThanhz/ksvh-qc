import { withClientSort } from '@/utils/table-sort'
import { Table, Typography } from 'antd'
import type { ColumnsType } from 'antd/es/table'
import { useMemo } from 'react'
import { TableActions } from '@/components/data-display/TableActions'
import { TableCard } from '@/components/data-display/TableCard'
import { actionColumnWidth } from '@/components/data-display/tableActions.utils'
import { moduleLabel, type PermissionInfo } from '@/features/roles/roles.types'
import { PERMISSIONS } from '@/permissions'

export type ExtendedPermission = PermissionInfo & {
  apiPath?: string
  method?: string
  isCustom?: boolean
}

const METHOD_HEX: Record<string, string> = {
  GET: '#16a34a',
  POST: '#2563eb',
  PUT: '#d97706',
  PATCH: '#0f172a',
  DELETE: '#dc2626',
}

interface PermissionTableProps {
  loading: boolean
  dataSource: ExtendedPermission[]
  onView: (p: ExtendedPermission) => void
  onEdit: (p: ExtendedPermission) => void
  onDelete: (p: ExtendedPermission) => void
}

export function PermissionTable({
  loading,
  dataSource,
  onView,
  onEdit,
  onDelete,
}: PermissionTableProps) {
  const columns = useMemo<ColumnsType<ExtendedPermission>>(
    () => [
      {
        title: '#',
        key: 'index',
        width: 56,
        align: 'center',
        render: (_, __, i) => i + 1,
      },
      {
        title: 'Tên quyền',
        dataIndex: 'description',
        width: 490,
        render: (d: string, p) => (
          <div>
            <span className="cell-title-link" onClick={() => onView(p)}>
              {d}
            </span>
            <div style={{ fontSize: 12, color: 'var(--app-text-secondary)', marginTop: 2 }}>
              Mã: <code>{p.code}</code>
            </div>
          </div>
        ),
      },
      {
        title: 'Đường dẫn API',
        dataIndex: 'apiPath',
        width: 270,
        render: (path: string) => (
          <Typography.Text style={{ fontFamily: 'var(--font-family-code)', fontSize: 13, color: '#334155' }}>
            {path}
          </Typography.Text>
        ),
      },
      {
        title: 'Phương thức',
        dataIndex: 'method',
        width: 140,
        render: (m: string) => (
          <span
            style={{
              fontWeight: 700,
              fontSize: 12.5,
              color: METHOD_HEX[m] ?? '#0f172a',
              fontFamily: 'var(--font-family-code)',
            }}
          >
            {m}
          </span>
        ),
      },
      {
        title: 'Phân hệ',
        dataIndex: 'module',
        width: 220,
        render: (m: string) => (
          <div>
            <div style={{ fontWeight: 600, fontSize: 12.5, color: '#334155', fontFamily: 'var(--font-family-code)' }}>
              {m.toUpperCase()}
            </div>
            <div style={{ fontSize: 12, color: 'var(--app-text-secondary)' }}>{moduleLabel(m)}</div>
          </div>
        ),
      },
      {
        title: 'Thao tác',
        key: 'actions',
        width: actionColumnWidth(3),
        className: 'col-actions',
        align: 'center',
        render: (_, p) => (
          <TableActions
            onView={() => onView(p)}
            onEdit={() => onEdit(p)}
            editLabel="Chỉnh sửa quyền"
            editAccess={PERMISSIONS.ROLE.MANAGE}
            onDelete={() => onDelete(p)}
            deleteAccess={PERMISSIONS.ROLE.MANAGE}
            recordName={p.description}
          />
        ),
      },
    ],
    [onView, onEdit, onDelete],
  )

  return (
    <TableCard>
      <Table<ExtendedPermission>
        rowKey="code"
        size="middle"
        loading={loading}
        dataSource={dataSource}
        columns={withClientSort(columns)}
        pagination={false}
        scroll={{ x: 1320 }}
      />
    </TableCard>
  )
}
