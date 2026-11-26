import { DatePicker, Tooltip } from 'antd'
import dayjs from 'dayjs'

interface Props {
  /** Hạn hoàn thành riêng của dòng (YYYY-MM-DD), hoặc null = theo hạn của kế hoạch. */
  value?: string | null
  /** Mốc sớm nhất: ngày bắt đầu kỳ hoặc ngày chấm dự kiến của dòng. */
  min?: dayjs.Dayjs
  /** Hạn hoàn thành chung của kế hoạch dùng làm placeholder mặc định. */
  planDeadline?: dayjs.Dayjs
  onChange: (value: string | null) => void
}

/** Ô "Hạn hoàn thành" của từng nhà hàng trong bảng phân công. */
export function PlanDeadlineCell({ value, min, planDeadline, onChange }: Props) {
  const date = value ? dayjs(value) : null
  const outOfRange = Boolean(date && min && date.isBefore(min, 'day'))
  const placeholder = planDeadline ? planDeadline.format('DD/MM/YYYY') : 'Hạn kế hoạch'

  return (
    <Tooltip title={outOfRange ? 'Hạn hoàn thành không được trước ngày bắt đầu hoặc ngày chấm dự kiến' : undefined}>
      <DatePicker
        value={date}
        format="DD/MM/YYYY"
        placeholder={placeholder}
        allowClear
        variant={date && !outOfRange ? 'borderless' : 'outlined'}
        status={outOfRange ? 'error' : undefined}
        style={{ width: '100%' }}
        disabledDate={(d) => (min ? d.isBefore(min, 'day') : false)}
        defaultPickerValue={date ?? planDeadline ?? min}
        onChange={(d) => onChange(d ? d.format('YYYY-MM-DD') : null)}
      />
    </Tooltip>
  )
}
