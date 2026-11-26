import { FileDoneOutlined } from '@ant-design/icons'
import { Button, Flex, Tag, Typography } from 'antd'
import React from 'react'

export interface TemplateFormDrawerHeaderProps {
  editing: boolean
  templateName?: string
  selectedCount: number
  totalCount: number
  onSelectAll: () => void
  onDeselectAll: () => void
}

export const TemplateFormDrawerHeader = React.memo(function TemplateFormDrawerHeader({
  editing,
  templateName,
  selectedCount,
  totalCount,
  onSelectAll,
  onDeselectAll,
}: TemplateFormDrawerHeaderProps) {
  return (
    <Flex align="center" justify="space-between">
      <Flex align="center" gap={12}>
        <span className="detail-drawer__icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
          <FileDoneOutlined />
        </span>
        <div>
          <Typography.Title level={5} className="detail-drawer__title">
            {editing ? `Chỉnh sửa mẫu phiếu: ${templateName ?? ''}` : 'Tạo mẫu phiếu kiểm tra định kỳ'}
          </Typography.Title>
          <div className="detail-drawer__subtitle">
            Bước 1: Chọn nhóm tiêu chí bên trái → Bước 2: Tích chọn tiêu chí (hoặc chọn tất cả) bên phải
          </div>
        </div>
      </Flex>
      <Flex align="center" gap={10}>
        <Tag
          color={selectedCount > 0 ? 'blue' : 'default'}
          style={{ margin: 0, padding: '4px 12px', borderRadius: 999, fontSize: 13, fontWeight: 600 }}
        >
          Đã chọn: {selectedCount} / {totalCount} tiêu chí
        </Tag>
        {selectedCount < totalCount && (
          <Button size="small" onClick={onSelectAll}>
            Chọn toàn bộ ({totalCount})
          </Button>
        )}
        {selectedCount > 0 && (
          <Button size="small" danger type="text" onClick={onDeselectAll}>
            Bỏ chọn hết
          </Button>
        )}
      </Flex>
    </Flex>
  )
})
