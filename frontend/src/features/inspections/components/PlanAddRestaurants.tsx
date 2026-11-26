import { BankOutlined } from '@ant-design/icons'
import { Button, Flex, Popconfirm, Select } from 'antd'
import { useMemo, useState } from 'react'
import type { OrgUnit } from '@/features/organizations/organizations.types'

export interface PlanAddRestaurantsProps {
  restaurants: readonly OrgUnit[]
  /** Nhà hàng đang có trong kế hoạch: hiện dấu ✓ trong danh sách, bỏ tick = gỡ khỏi kế hoạch. */
  takenIds: ReadonlySet<number>
  onAdd: (restaurantIds: number[]) => void
  onRemove: (restaurantIds: number[]) => void
}

/**
 * Ô chọn nhà hàng (bước đầu tiên): tick nhiều nhà hàng cùng lúc, dropdown giữ mở để chọn tiếp,
 * nhà hàng đã chọn có dấu ✓, ô hiển thị "Đã chọn N nhà hàng". Kèm nút thêm tất cả nhà hàng còn lại.
 * Ô công ty phía trước (chọn được nhiều công ty) lọc danh sách và nút "Thêm tất cả" / "Bỏ tất cả"; nhà hàng chia nhóm theo công ty.
 */
export function PlanAddRestaurants({ restaurants, takenIds, onAdd, onRemove }: PlanAddRestaurantsProps) {
  const [companyIds, setCompanyIds] = useState<number[]>([])
  const companies = useMemo(() => {
    const m = new Map<number, { name: string; code: string; count: number }>()
    for (const r of restaurants) {
      const c = m.get(r.companyId)
      if (c) c.count++
      else m.set(r.companyId, { name: r.companyName, code: r.companyCode || `CT-${r.companyId}`, count: 1 })
    }
    return [...m.entries()].sort((a, b) => a[1].name.localeCompare(b[1].name, 'vi'))
  }, [restaurants])
  const picked = new Set(companyIds)
  const shown = picked.size > 0 ? restaurants.filter((r) => picked.has(r.companyId)) : restaurants
  const remaining = shown.filter((r) => !takenIds.has(r.id))
  /** Nhà hàng đang có trong kế hoạch, trong phạm vi các công ty đang chọn (không chọn = tất cả). */
  const removable = shown.filter((r) => takenIds.has(r.id)).map((r) => r.id)
  const toOption = (r: OrgUnit) => ({
    value: r.id,
    label: `${r.code} – ${r.name}`,
    code: r.code,
    name: r.name,
    companyCode: r.companyCode,
  })
  // Chỉ 1 công ty: danh sách phẳng; nhiều hoặc tất cả: chia nhóm theo công ty
  const options = picked.size === 1
    ? shown.map(toOption)
    : companies.filter(([id]) => picked.size === 0 || picked.has(id)).map(([id, c]) => ({
        label: `${c.code} · ${c.name} (${c.count} NH)`,
        title: c.name,
        options: restaurants.filter((r) => r.companyId === id).map(toOption),
      }))

  return (
    <Flex vertical gap={6} style={{ flex: 1, minWidth: 0 }}>
      <Flex gap={8}>
        <Select<number[]>
          mode="multiple"
          allowClear
          showSearch={{ optionFilterProp: 'label', autoClearSearchValue: false }}
          placeholder={
            <span className="plan-add__placeholder">
              <BankOutlined /> Tất cả công ty ({companies.length})
            </span>
          }
          value={companyIds}
          onChange={setCompanyIds}
          maxTagCount={0}
          maxTagPlaceholder={() => {
            if (companyIds.length === 1) {
              const c = companies.find(([id]) => id === companyIds[0])?.[1]
              return (
                <span className="plan-add__count" title={c?.name}>
                  <BankOutlined style={{ marginRight: 5, color: '#2563eb' }} />
                  {c ? c.code : '1 công ty'}
                </span>
              )
            }
            return <span className="plan-add__count">{companyIds.length} công ty</span>
          }}
          options={companies.map(([id, c]) => ({
            value: id,
            label: `${c.code} – ${c.name}`,
            code: c.code,
            name: c.name,
            count: c.count,
          }))}
          optionRender={(o) => {
            const c = o.data as { code: string; name: string; count: number }
            return (
              <div className="plan-company-item">
                <div className="plan-company-item__icon">
                  <BankOutlined />
                </div>
                <div className="plan-company-item__content">
                  <div className="plan-company-item__top">
                    <span className="plan-company-item__code">{c.code}</span>
                    <span className="plan-company-item__badge">{c.count} nhà hàng</span>
                  </div>
                  <div className="plan-company-item__name" title={c.name}>
                    {c.name}
                  </div>
                </div>
              </div>
            )
          }}
          popupMatchSelectWidth={560}
          classNames={{ popup: { root: 'plan-popup' } }}
          className="plan-add"
          style={{ width: 260, flex: '0 0 auto' }}
        />
        <Select<number[]>
          mode="multiple"
          value={[...takenIds]}
          showSearch={{ optionFilterProp: 'label', autoClearSearchValue: false }}
          placeholder={<span className="plan-add__placeholder">Tick một hoặc nhiều nhà hàng – gõ mã hoặc tên để tìm</span>}
          maxTagCount={0}
          maxTagPlaceholder={() => <span className="plan-add__count">Đã chọn {takenIds.size} nhà hàng</span>}
          onSelect={(id: number) => onAdd([id])}
          onDeselect={(id: number) => onRemove([id])}
          options={options}
          notFoundContent="Không tìm thấy nhà hàng"
          optionRender={(o) => {
            const data = o.data as { code?: string; name?: string; label?: string }
            const isTaken = takenIds.has(Number(o.value))
            return (
              <div className="plan-rest-opt">
                {data.code && <span className="plan-rest-opt__code">{data.code}</span>}
                <span className="plan-rest-opt__name">{data.name ?? data.label}</span>
                {isTaken && <span className="plan-rest-opt__taken">Đã chọn</span>}
              </div>
            )
          }}
          popupMatchSelectWidth={480}
          classNames={{ popup: { root: 'plan-popup' } }}
          className="plan-add"
          style={{ flex: 1, minWidth: 0 }}
        />
        <Button disabled={remaining.length === 0} onClick={() => onAdd(remaining.map((r) => r.id))}>
          Thêm tất cả ({remaining.length})
        </Button>
        {removable.length > 0 && (
          <Popconfirm
            title={`Bỏ ${removable.length} nhà hàng khỏi kế hoạch?`}
            description={companyIds.length > 0 ? 'Chỉ bỏ nhà hàng của các công ty đang chọn.' : 'Bảng phân công sẽ trống, chưa lưu thì vẫn thêm lại được.'}
            okText="Bỏ tất cả"
            okButtonProps={{ danger: true }}
            cancelText="Huỷ"
            onConfirm={() => onRemove(removable)}
          >
            <Button danger type="text">Bỏ tất cả ({removable.length})</Button>
          </Popconfirm>
        )}
      </Flex>
      <span className="plan-add__hint">
        Nhà hàng vừa thêm được tick sẵn – chọn ở ô "Giao cho…" để giao hàng loạt, hoặc chọn người trên từng dòng
      </span>
    </Flex>
  )
}
