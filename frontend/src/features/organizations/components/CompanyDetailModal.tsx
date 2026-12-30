import { BankOutlined, BarcodeOutlined } from '@ant-design/icons'
import { ActiveBadge } from '@/features/organizations/components/ActiveBadge'
import { DetailModal } from '@/components/feedback/DetailModal'
import type { Company } from '@/features/organizations/organizations.types'
import { formatDateTime } from '@/utils/format-date'

export interface CompanyDetailModalProps {
  open: boolean
  company?: Company
  onClose: () => void
}

export function CompanyDetailModal({ open, company, onClose }: CompanyDetailModalProps) {
  if (!company) return null

  return (
    <DetailModal
      open={open}
      title="Chi tiết công ty"
      icon={<BankOutlined />}
      hero={{
        avatar: <BankOutlined />,
        eyebrow: 'Công ty',
        title: company.name,
        status: <ActiveBadge active={company.active} />,
        description: company.englishName,
        chips: [{ icon: <BarcodeOutlined />, label: company.code }],
      }}
      audit={{ createdAt: formatDateTime(company.createdAt), updatedAt: formatDateTime(company.updatedAt) }}
      onClose={onClose}
    />
  )
}
