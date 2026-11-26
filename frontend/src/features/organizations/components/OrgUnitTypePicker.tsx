import { ApartmentOutlined, CheckCircleFilled, ShopOutlined } from '@ant-design/icons'
import { Col, Row } from 'antd'
import type { ReactNode } from 'react'
import type { OrgUnitType } from '@/features/organizations/organizations.types'

const UNIT_TYPE_CARDS: {
  value: OrgUnitType
  title: string
  subtitle: string
  icon: ReactNode
  accent: string
  bgActive: string
}[] = [
  {
    value: 'RESTAURANT',
    title: 'Nhà hàng / Cơ sở vận hành',
    subtitle: 'Cơ sở kinh doanh F&B được kiểm tra định kỳ, đột xuất & định vị GPS',
    icon: <ShopOutlined />,
    accent: '#2563eb',
    bgActive: 'rgba(37, 99, 235, 0.06)',
  },
  {
    value: 'DEPARTMENT',
    title: 'Phòng ban / Khối văn phòng',
    subtitle: 'Phòng ban nghiệp vụ, Bếp trung tâm hoặc Trung tâm điều hành trực thuộc công ty',
    icon: <ApartmentOutlined />,
    accent: '#0891b2',
    bgActive: 'rgba(8, 145, 178, 0.06)',
  },
]

export interface OrgUnitTypePickerProps {
  value: OrgUnitType
  onChange: (value: OrgUnitType) => void
}

/** Hai thẻ chọn phân loại đơn vị: Nhà hàng / Phòng ban. */
export function OrgUnitTypePicker({ value, onChange }: OrgUnitTypePickerProps) {
  const unitType = value
  return (
    <Row gutter={12}>
      {UNIT_TYPE_CARDS.map((card) => {
        const selected = unitType === card.value
        return (
          <Col xs={24} sm={12} key={card.value}>
            <div
              role="button"
              tabIndex={0}
              onClick={() => onChange(card.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  onChange(card.value)
                }
              }}
              style={{
                position: 'relative',
                padding: '14px 16px',
                borderRadius: 14,
                border: selected ? `2px solid ${card.accent}` : '1px solid rgba(15, 23, 42, 0.1)',
                background: selected ? '#ffffff' : '#f8fafc',
                boxShadow: selected
                  ? `0 4px 16px -2px ${card.accent}33, 0 1px 3px rgba(0, 0, 0, 0.05)`
                  : '0 1px 2px rgba(15, 23, 42, 0.03)',
                cursor: 'pointer',
                transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: 12,
              }}
            >
              <span
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: selected
                    ? `linear-gradient(135deg, ${card.accent} 0%, ${card.accent}dd 100%)`
                    : '#f1f5f9',
                  color: selected ? '#ffffff' : '#64748b',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 18,
                  flexShrink: 0,
                  boxShadow: selected ? `0 2px 8px ${card.accent}44` : 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                {card.icon}
              </span>
              <div style={{ flex: 1, minWidth: 0, paddingRight: 16 }}>
                <div
                  style={{
                    fontSize: 13.5,
                    fontWeight: 700,
                    color: selected ? '#0f172a' : '#334155',
                    marginBottom: 2,
                  }}
                >
                  {card.title}
                </div>
                <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.35 }}>
                  {card.subtitle}
                </div>
              </div>
              {selected && (
                <CheckCircleFilled
                  style={{
                    position: 'absolute',
                    top: 12,
                    right: 12,
                    fontSize: 16,
                    color: card.accent,
                  }}
                />
              )}
            </div>
          </Col>
        )
      })}
    </Row>
  )
}
