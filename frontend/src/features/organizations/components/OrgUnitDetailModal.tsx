import { ApartmentOutlined, BarcodeOutlined, EditOutlined, EnvironmentOutlined, ShopOutlined } from '@ant-design/icons'
import { Button, Space, Typography } from 'antd'
import { DetailModal, type DetailField } from '@/components/feedback/DetailModal'
import { EscalationCell } from '@/features/organizations/components/EscalationCell'
import { ActiveBadge } from '@/features/organizations/components/ActiveBadge'
import type { OrgUnit, UserRef } from '@/features/organizations/organizations.types'
import { formatDateTime } from '@/utils/format-date'

export interface OrgUnitDetailModalProps {
  open: boolean
  unit?: OrgUnit
  onClose: () => void
  onEdit?: (unit: OrgUnit) => void
}

const formatUser = (u: UserRef | null) => (u ? `${u.fullName} (${u.username})` : '—')

export function OrgUnitDetailModal({ open, unit, onClose, onEdit }: OrgUnitDetailModalProps) {
  if (!unit) return null
  const isDepartment = unit.unitType === 'DEPARTMENT'
  const title = isDepartment ? 'Chi tiết phòng ban' : 'Chi tiết nhà hàng'

  const hasCoords = unit.latitude !== null && unit.longitude !== null
  const mapUrl = hasCoords ? `https://www.google.com/maps?q=${unit.latitude},${unit.longitude}` : null

  const fields: DetailField[] = [
    { label: 'Công ty', value: `${unit.companyCode} – ${unit.companyName}`, span: 2 },
  ]

  if (isDepartment) {
    fields.push({ label: 'Địa chỉ / Vị trí', value: unit.address ?? '—', span: 2 })
  } else {
    fields.push(
      { label: 'Địa chỉ', value: unit.address ?? '—', span: 2 },
      { label: 'Cửa hàng trưởng', value: formatUser(unit.storeManager) },
      { label: 'OBM', value: formatUser(unit.obm) },
      {
        label: 'Toạ độ GPS',
        value: hasCoords ? (
          <Space>
            <span>{`${unit.latitude?.toFixed(6)}, ${unit.longitude?.toFixed(6)}`}</span>
            <Typography.Link href={mapUrl!} target="_blank" rel="noopener noreferrer">
              <EnvironmentOutlined /> Bản đồ
            </Typography.Link>
          </Space>
        ) : (
          '—'
        ),
      },
      {
        label: 'Bán kính check-in',
        value: unit.checkinRadiusM ? `${unit.checkinRadiusM} mét` : '—',
      },
      {
        label: 'Ngưỡng nâng mức',
        value: <EscalationCell unit={unit} />,
      },
    )
  }

  const extraFooter = onEdit ? (
    <Button
      key="edit"
      icon={<EditOutlined />}
      onClick={() => {
        onClose()
        onEdit(unit)
      }}
    >
      Chỉnh sửa
    </Button>
  ) : undefined

  return (
    <DetailModal
      open={open}
      title={title}
      icon={isDepartment ? <ApartmentOutlined /> : <ShopOutlined />}
      hero={{
        avatar: isDepartment ? <ApartmentOutlined /> : <ShopOutlined />,
        eyebrow: isDepartment ? 'Phòng ban' : 'Nhà hàng',
        title: unit.name,
        status: <ActiveBadge active={unit.active} />,
        chips: [{ icon: <BarcodeOutlined />, label: unit.code }],
      }}
      audit={{ createdAt: formatDateTime(unit.createdAt), updatedAt: formatDateTime(unit.updatedAt) }}
      width={720}
      fields={fields}
      extraFooter={extraFooter}
      onClose={onClose}
    />
  )
}
