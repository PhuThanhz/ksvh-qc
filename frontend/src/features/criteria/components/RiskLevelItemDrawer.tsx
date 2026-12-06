import { EditOutlined, SafetyCertificateOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import { RiskLevelTag } from '@/components/data-display/RiskLevelTag'
import { DetailModal } from '@/components/feedback/DetailModal'
import type { RiskLevel, RiskLevelVersion } from '@/features/criteria/criteria.types'
import { formatDateTime } from '@/utils/format-date'

const fmt = (n: number) => n.toLocaleString('vi-VN')

interface RiskLevelItemDrawerProps {
  level: RiskLevel | null
  currentVersion?: RiskLevelVersion
  editable: boolean
  onClose: () => void
  onEditVersion: (version: RiskLevelVersion) => void
}

export function RiskLevelItemDrawer({
  level,
  currentVersion,
  editable,
  onClose,
  onEditVersion,
}: RiskLevelItemDrawerProps) {
  return (
    <DetailModal
      open={Boolean(level)}
      title="Chi tiết mức phân loại rủi ro"
      icon={<SafetyCertificateOutlined />}
      onClose={onClose}
      hero={
        level
          ? {
              avatar: <SafetyCertificateOutlined />,
              eyebrow: 'Mức độ rủi ro',
              title: `${level.code} – ${level.name}`,
              status: <RiskLevelTag code={level.code} />,
              description: level.action || undefined,
            }
          : undefined
      }
      audit={
        currentVersion
          ? {
              updatedBy: currentVersion.updatedByName,
              updatedAt: currentVersion.updatedAt ? formatDateTime(currentVersion.updatedAt) : undefined,
            }
          : undefined
      }
      fields={
        level
          ? [
              { label: 'Mã mức rủi ro', value: <RiskLevelTag code={level.code} /> },
              { label: 'Tên mức rủi ro', value: <b>{level.name}</b> },
              {
                label: 'Khoảng điểm vi phạm',
                value:
                  level.maxScore == null
                    ? `Từ ${fmt(level.minScore)} điểm trở lên`
                    : `Từ ${fmt(level.minScore)} đến dưới ${fmt(level.maxScore)} điểm`,
              },
              {
                label: 'Thời hạn khắc phục bắt buộc',
                value: <b>{level.remediationDays === 0 ? 'Xử lý ngay' : `${level.remediationDays} ngày`}</b>,
              },
              {
                label: 'Hành động bắt buộc khi vi phạm',
                span: 2,
                value: level.action || '—',
              },
            ]
          : []
      }
      extraFooter={
        editable &&
        currentVersion && (
          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => {
              onClose()
              onEditVersion(currentVersion)
            }}
          >
            Cập nhật thang phân loại
          </Button>
        )
      }
    />
  )
}
