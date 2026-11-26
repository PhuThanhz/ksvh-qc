import { Button, Flex, Typography } from 'antd'
import React from 'react'

export interface TemplateFormDrawerFooterProps {
  error?: string
  selectedCount: number
  selectedGroupCount: number
  totalGroupCount: number
  loading: boolean
  saving: boolean
  editing: boolean
  onClose: () => void
  onSubmit: () => void
}

export const TemplateFormDrawerFooter = React.memo(function TemplateFormDrawerFooter({
  error,
  selectedCount,
  selectedGroupCount,
  totalGroupCount,
  loading,
  saving,
  editing,
  onClose,
  onSubmit,
}: TemplateFormDrawerFooterProps) {
  return (
    <Flex align="center" justify="space-between" gap={12} wrap>
      <div>
        {error ? (
          <Typography.Text type="danger" style={{ fontSize: 13, fontWeight: 600 }}>
            {error}
          </Typography.Text>
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 13 }}>
            {selectedCount === 0
              ? 'Chưa chọn tiêu chí nào cho mẫu phiếu'
              : `Đã chọn ${selectedCount} tiêu chí thuộc ${selectedGroupCount}/${totalGroupCount} nhóm tiêu chí`}
          </Typography.Text>
        )}
      </div>
      <Flex gap={8}>
        <Button onClick={onClose}>Huỷ</Button>
        <Button type="primary" loading={saving} disabled={loading} onClick={onSubmit}>
          {editing ? 'Lưu thay đổi' : 'Tạo mẫu phiếu'}
        </Button>
      </Flex>
    </Flex>
  )
})
