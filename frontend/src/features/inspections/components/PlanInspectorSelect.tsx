import { WarningOutlined } from '@ant-design/icons'
import { Select } from 'antd'
import type { CSSProperties } from 'react'
import type { PlanInspectorOption } from '@/features/inspections/hooks/usePlanInspectorOptions'

interface Props {
  options: PlanInspectorOption[]
  value?: number | null
  onChange: (id: number) => void
  placeholder?: string
  /** Ô trên dòng: chưa chọn thì viền cam, đã chọn thì phẳng. */
  highlightEmpty?: boolean
  style?: CSSProperties
}

/** Ô chọn chuyên viên KSVH: mỗi lựa chọn hiện MSNV, số nhà hàng đang giao, lịch ở kế hoạch khác, cảnh báo trùng ngày. */
export function PlanInspectorSelect({ options, value, onChange, placeholder = 'Chọn chuyên viên', highlightEmpty, style }: Props) {
  const empty = !value
  return (
    <Select<number, PlanInspectorOption>
      showSearch={{
        filterOption: (input, o) => !!o && `${o.code} ${o.label}`.toLowerCase().includes(input.trim().toLowerCase()),
      }}
      placeholder={placeholder}
      variant={highlightEmpty && !empty ? 'borderless' : 'outlined'}
      status={highlightEmpty && empty ? 'warning' : undefined}
      value={value || undefined}
      onChange={onChange}
      options={options}
      popupMatchSelectWidth={380}
      classNames={{ popup: { root: 'plan-popup' } }}
      notFoundContent="Không có chuyên viên phù hợp"
      optionRender={(o) => {
        const d = o.data
        return (
          <div className="plan-insp-opt">
            <span className="plan-insp-opt__code">{d.code}</span>
            <span className="plan-insp-opt__name">{d.label}</span>
            <span className="plan-insp-opt__meta">
              {d.clash > 0 && <b className="plan-insp-opt__clash"><WarningOutlined /> trùng {d.clash} ngày</b>}
              {d.others > 0 && <span title="Số lịch đã có ở kế hoạch khác trong kỳ">{d.others} KH khác</span>}
              <span className={d.load > 0 ? 'plan-insp-opt__load has-load' : 'plan-insp-opt__load'} title="Số nhà hàng đang giao trong kế hoạch này">
                {d.load} NH
              </span>
            </span>
          </div>
        )
      }}
      style={{ width: '100%', ...style }}
    />
  )
}
