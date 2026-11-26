import { Col, Flex, Form, Row, Switch } from 'antd'
import React from 'react'
import { Controller, type Control } from 'react-hook-form'
import { FormInput } from '@/components/data-entry/FormInput'
import { FormSelect } from '@/components/data-entry/FormSelect'
import type { TemplateFormValues } from '@/features/criteria/schemas/criteria.schema'

const INSPECTION_TYPE_OPTIONS = [
  { value: 'PERIODIC', label: 'Định kỳ' },
  { value: 'SURPRISE', label: 'Đột xuất' },
]

export interface TemplateBasicInfoFieldsProps {
  control: Control<TemplateFormValues>
  editing: boolean
  companyOptions: { value: number; label: string }[]
  companyLoading: boolean
}

export const TemplateBasicInfoFields = React.memo(function TemplateBasicInfoFields({
  control,
  editing,
  companyOptions,
  companyLoading,
}: TemplateBasicInfoFieldsProps) {
  return (
    <div
      style={{
        background: 'rgba(255, 255, 255, 0.88)',
        border: '1px solid rgba(255, 255, 255, 0.7)',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.04)',
        borderRadius: 16,
        padding: '16px 20px 4px',
        flexShrink: 0,
      }}
    >
      <Row gutter={16} align="middle">
        <Col xs={24} sm={6} md={4}>
          <FormInput
            control={control}
            name="code"
            label="Mã mẫu (Tự sinh)"
            required
            maxLength={30}
            placeholder="Tự động sinh"
          />
        </Col>
        <Col xs={24} sm={18} md={6}>
          <FormInput
            control={control}
            name="name"
            label="Tên mẫu phiếu kiểm tra"
            required
            autoFocus={!editing}
            maxLength={200}
            placeholder="VD: Mẫu kiểm tra nhà hàng"
          />
        </Col>
        <Col xs={24} sm={12} md={4}>
          <FormSelect
            control={control}
            name="inspectionType"
            label="Loại kiểm tra"
            options={INSPECTION_TYPE_OPTIONS}
            placeholder="Chọn loại"
          />
        </Col>
        <Col xs={24} sm={12} md={4}>
          <FormSelect
            control={control}
            name="companyId"
            label="Công ty áp dụng"
            placeholder="Dùng chung toàn chuỗi"
            allowClear
            showSearch={{ optionFilterProp: 'label' }}
            options={companyOptions}
            loading={companyLoading}
          />
        </Col>
        <Col xs={24} sm={12} md={4}>
          <FormInput
            control={control}
            name="description"
            label="Ghi chú / Mô tả"
            maxLength={500}
            placeholder="Phạm vi áp dụng mẫu..."
          />
        </Col>
        <Col xs={24} sm={12} md={2}>
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <Form.Item label="Trạng thái">
                <Flex align="center" gap={8}>
                  <Switch checked={Boolean(field.value)} onChange={(val) => field.onChange(val)} />
                  <span style={{ fontSize: 13, fontWeight: 500, color: '#0f172a' }}>
                    {field.value ? 'Đang dùng' : 'Ngưng'}
                  </span>
                </Flex>
              </Form.Item>
            )}
          />
        </Col>
      </Row>
    </div>
  )
})
