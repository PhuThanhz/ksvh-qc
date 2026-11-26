import { DatePicker, Tooltip } from 'antd'
import dayjs from 'dayjs'

interface Props {
  /** Ngày chấm dự kiến (YYYY-MM-DD) hoặc trống = chuyên viên tự sắp lịch trước hạn. */
  value?: string | null
  /** Khoảng được chọn: từ đầu kỳ (không trước hôm nay) đến hạn hoàn thành của kế hoạch. */
  min: dayjs.Dayjs
  max?: dayjs.Dayjs
  onChange: (value: string | null) => void
}

/** Ô "Ngày chấm dự kiến" của một dòng phân công; server kiểm tra lại ngày phải nằm trong kỳ kế hoạch. */
export function PlanScheduleCell({ value, min, max, onChange }: Props) {
  const date = value ? dayjs(value) : null
  const outOfRange = !!date && (date.isBefore(min, 'day') || (!!max && date.isAfter(max, 'day')))
  return (
    <Tooltip title={outOfRange ? 'Ngày chấm nằm ngoài kỳ kế hoạch / sau hạn hoàn thành' : undefined}>
      <DatePicker
        value={date}
        format="DD/MM/YYYY"
        placeholder="Tự sắp lịch"
        allowClear
        variant={date && !outOfRange ? 'borderless' : 'outlined'}
        status={outOfRange ? 'error' : undefined}
        style={{ width: '100%' }}
        disabledDate={(d) => d.isBefore(min, 'day') || (!!max && d.isAfter(max, 'day'))}
        defaultPickerValue={min}
        onChange={(d) => onChange(d ? d.format('YYYY-MM-DD') : null)}
      />
    </Tooltip>
  )
}
