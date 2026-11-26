import { DeleteOutlined } from '@ant-design/icons'
import { Button, Flex, Popconfirm, Select } from 'antd'
import { PlanAddRestaurants } from '@/features/inspections/components/PlanAddRestaurants'
import { PlanInspectorSelect } from '@/features/inspections/components/PlanInspectorSelect'
import type { PlanInspectorOption } from '@/features/inspections/hooks/usePlanInspectorOptions'
import type { OrgUnit } from '@/features/organizations/organizations.types'

export interface PlanBoardToolbarProps {
  surprise: boolean
  rowCount: number
  restaurants: readonly OrgUnit[]
  takenIds: ReadonlySet<number>
  /** Số dòng đang tick trong bảng (chờ giao chuyên viên). */
  selectedCount: number
  scopeOptions: { value: number; label: string }[]
  onAdd: (restaurantIds: number[]) => void
  onRemove: (restaurantIds: number[]) => void
  onApplyScopeToAll: (id: number) => void
  onClearSelection: () => void
  inspectorOptions: PlanInspectorOption[]
  /** Giao các dòng đang tick cho chuyên viên được chọn. */
  onAssignSelected: (inspectorId: number) => void
  /** Bỏ các dòng đang tick khỏi kế hoạch. */
  onRemoveSelected: () => void
}

/** Thanh trên bảng phân công: chọn nhà hàng (bước 1), áp mẫu/chuyên đề cho tất cả, nhắc giao chuyên viên cho dòng đang tick. */
export function PlanBoardToolbar(p: PlanBoardToolbarProps) {
  return (
    <>
      {/* Tiêu đề nhóm nằm ngoài thẻ trắng (kiểu danh sách nhóm của Apple) */}
      <div className="plan-group__head">
        <h4 className="plan-group__title">
          Phân công <em>{p.rowCount} nhà hàng</em>
        </h4>
      </div>
      <div className="plan-board__bar">
        <div className="plan-board__form">
          <span className="plan-board__label">Nhà hàng <span className="req-mark">*</span></span>
          <PlanAddRestaurants restaurants={p.restaurants} takenIds={p.takenIds} onAdd={p.onAdd} onRemove={p.onRemove} />
          {p.rowCount >= 2 && (
            <>
              <span className="plan-board__label">{p.surprise ? 'Chuyên đề' : 'Mẫu phiếu'}</span>
              <Flex align="center" gap={10} wrap>
                <Select
                  placeholder={p.surprise ? 'Thêm chuyên đề cho tất cả nhà hàng' : 'Áp cho tất cả nhà hàng'}
                  value={null}
                  onChange={(v: number | null) => v && p.onApplyScopeToAll(v)}
                  options={p.scopeOptions}
                  popupMatchSelectWidth={false}
                classNames={{ popup: { root: 'plan-popup' } }}
                  style={{ width: 280 }}
                />
                <span className="plan-board__note">hoặc chọn riêng ở từng dòng trong bảng</span>
              </Flex>
            </>
          )}
        </div>
        {p.selectedCount > 0 && (
          <div className="plan-board__selection">
            <span>Đang tick <b>{p.selectedCount}</b> nhà hàng – giao cho</span>
            <PlanInspectorSelect options={p.inspectorOptions} onChange={p.onAssignSelected} placeholder="Chọn chuyên viên…" style={{ width: 260 }} />
            <Popconfirm
            title={`Bỏ ${p.selectedCount} nhà hàng khỏi kế hoạch?`}
            description="Chỉ xoá khỏi bảng đang lập, chưa lưu thì vẫn thêm lại được."
            okText="Xoá"
            okButtonProps={{ danger: true }}
            cancelText="Huỷ"
            onConfirm={p.onRemoveSelected}
          >
            <Button danger size="small" icon={<DeleteOutlined />} style={{ marginLeft: 'auto' }}>
              Xoá {p.selectedCount} dòng
            </Button>
          </Popconfirm>
          <Button type="link" size="small" onClick={p.onClearSelection}>Bỏ tick</Button>
          </div>
        )}
      </div>
    </>
  )
}
