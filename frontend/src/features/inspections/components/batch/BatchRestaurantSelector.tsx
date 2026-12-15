import { Button, Form, Select, Space, type FormInstance } from 'antd'
import { useMemo, useState } from 'react'
import { FormSection } from '@/components/data-entry/FormSection'
import type { OrgUnit } from '@/features/organizations/organizations.types'

interface Props {
  form: FormInstance
  restaurants: OrgUnit[]
}

export function BatchRestaurantSelector({ form, restaurants }: Props) {
  const selectedRestaurantIds = Form.useWatch('restaurantIds', form) ?? []
  const [companyFilter, setCompanyFilter] = useState<number | undefined>(undefined)

  const allActive = useMemo(() => restaurants.filter((r) => r.active), [restaurants])

  const companies = useMemo(() => {
    const map = new Map<number, string>()
    allActive.forEach((r) => {
      if (r.companyId && r.companyName) {
        map.set(r.companyId, r.companyName)
      }
    })
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }))
  }, [allActive])

  const available = useMemo(() => {
    if (!companyFilter) return allActive
    return allActive.filter((r) => r.companyId === companyFilter)
  }, [allActive, companyFilter])

  const selectAll = () => {
    form.setFieldValue(
      'restaurantIds',
      available.map((r) => r.id),
    )
  }

  const clearSelection = () => {
    form.setFieldValue('restaurantIds', [])
  }

  return (
    <FormSection
      title="Nhà hàng"
      extra={
        <Space size={0}>
          {selectedRestaurantIds.length > 0 && (
            <Button type="link" size="small" onClick={clearSelection}>
              Bỏ chọn
            </Button>
          )}
          <Button type="link" size="small" onClick={selectAll}>
            Chọn tất cả ({available.length})
          </Button>
        </Space>
      }
    >
      <Form.Item label="Lọc theo công ty">
        <Select
          allowClear
          placeholder="Tất cả công ty"
          value={companyFilter}
          onChange={setCompanyFilter}
          options={companies.map((c) => ({ value: c.id, label: c.name }))}
        />
      </Form.Item>
      <Form.Item
        label={`Nhà hàng${selectedRestaurantIds.length > 0 ? ` (${selectedRestaurantIds.length})` : ''}`}
        name="restaurantIds"
        rules={[{ required: true, message: 'Vui lòng chọn ít nhất một nhà hàng' }]}
      >
        <Select
          mode="multiple"
          maxTagCount="responsive"
          placeholder="Chọn nhà hàng"
          showSearch={{ optionFilterProp: 'label' }}
          options={available.map((r) => ({
            value: r.id,
            label: `${r.code} - ${r.name}${r.companyName ? ` [${r.companyName}]` : ''}`,
          }))}
        />
      </Form.Item>
    </FormSection>
  )
}
