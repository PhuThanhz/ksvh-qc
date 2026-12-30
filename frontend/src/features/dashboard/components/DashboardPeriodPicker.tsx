import { CalendarOutlined, DownOutlined } from '@ant-design/icons'
import { Button, DatePicker, Popover } from 'antd'
import dayjs, { type Dayjs } from 'dayjs'
import { useState } from 'react'
import {
  customPeriod,
  MAX_PERIOD_DAYS,
  PERIOD_PRESETS,
  periodDates,
  presetPeriod,
  type DashboardPeriod,
} from '@/features/dashboard/dashboard.period'

export interface DashboardPeriodPickerProps {
  value: DashboardPeriod
  onChange: (period: DashboardPeriod) => void
}

/** Chọn kỳ thống kê: bấm một mốc có sẵn (Hôm qua, Tuần này…) hoặc tự chọn từ ngày – đến ngày. */
export function DashboardPeriodPicker({ value, onChange }: DashboardPeriodPickerProps) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState<Dayjs | null>(null)
  const [to, setTo] = useState<Dayjs | null>(null)
  const tooLong = Boolean(from && to && Math.abs(to.diff(from, 'day')) > MAX_PERIOD_DAYS)

  const onOpenChange = (next: boolean) => {
    if (next) {
      setFrom(dayjs(value.from))
      setTo(dayjs(value.to))
    }
    setOpen(next)
  }
  const apply = (period?: DashboardPeriod) => {
    if (period) onChange(period)
    setOpen(false)
  }
  const isFuture = (d: Dayjs) => d.isAfter(dayjs(), 'day')

  const content = (
    <div className="period-panel">
      <div className="period-panel__presets">
        {PERIOD_PRESETS.map((p) => (
          <button
            key={p.key}
            type="button"
            className="period-panel__preset"
            aria-pressed={value.key === p.key}
            onClick={() => apply(presetPeriod(p.key))}
          >
            {p.name}
          </button>
        ))}
      </div>
      <div className="period-panel__custom">
        <label>
          <span>Từ ngày</span>
          <DatePicker value={from} onChange={setFrom} format="DD/MM/YYYY" allowClear={false} disabledDate={isFuture} inputReadOnly />
        </label>
        <label>
          <span>Đến ngày</span>
          <DatePicker value={to} onChange={setTo} format="DD/MM/YYYY" allowClear={false} disabledDate={isFuture} inputReadOnly />
        </label>
      </div>
      {tooLong && <div className="period-panel__error" role="alert">Chỉ xem được tối đa 3 năm mỗi lần.</div>}
      <Button type="primary" block disabled={!from || !to || tooLong} onClick={() => from && to && apply(customPeriod(from, to))}>
        Xem khoảng ngày này
      </Button>
    </div>
  )

  return (
    <Popover content={content} trigger="click" placement="bottomRight" arrow={false} open={open} onOpenChange={onOpenChange}>
      <Button icon={<CalendarOutlined />} aria-label={`Kỳ thống kê: ${value.name}`} aria-expanded={open}>
        {value.key ? value.name : periodDates(value.from, value.to)}
        <DownOutlined style={{ fontSize: 10 }} />
      </Button>
    </Popover>
  )
}
