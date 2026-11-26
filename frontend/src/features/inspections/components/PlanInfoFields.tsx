import { DatePicker, Form, Input, Segmented } from 'antd'
import type { FormInstance } from 'antd'
import dayjs from 'dayjs'
import { defaultPlanTitle, type PlanInfoValues, type PlanKind } from '@/features/inspections/components/planInfo.utils'

interface Props<T extends PlanInfoValues> {
  form: FormInstance<T>
  kind: PlanKind
  isEdit: boolean
}

/** Dải thông tin chung của kế hoạch: loại, kỳ (tháng/năm), tiêu đề, hạn hoàn thành, ghi chú. */
export function PlanInfoFields<T extends PlanInfoValues>({ form, kind, isEdit }: Props<T>) {
  // FormInstance generic không suy ra được tên trường từ T → thao tác qua bản không kiểu
  const f = form as unknown as FormInstance
  const period = Form.useWatch('period', f) as dayjs.Dayjs | undefined
  const periodStart = (period ?? dayjs()).startOf('month')

  /** Tiêu đề còn là tiêu đề tự sinh thì cập nhật theo loại / kỳ mới; người dùng đã sửa tay thì giữ nguyên. */
  const syncTitle = (nextKind: PlanKind, nextPeriod: dayjs.Dayjs) => {
    if (f.getFieldValue('title') === defaultPlanTitle(kind, periodStart)) {
      f.setFieldValue('title', defaultPlanTitle(nextKind, nextPeriod))
    }
  }

  const onPeriodChange = (next: dayjs.Dayjs | null) => {
    if (!next) return
    syncTitle(kind, next)
    // Hạn mặc định = cuối tháng của kỳ (không sớm hơn hôm nay)
    const end = next.endOf('month')
    f.setFieldValue('deadline', end.isBefore(dayjs(), 'day') ? dayjs().endOf('day') : end)
  }

  return (
    <section className="plan-group">
      <h4 className="plan-group__title">Thông tin kế hoạch</h4>
      <div className="plan-group__card plan-info">
      <Form.Item name="inspectionKind" label="Loại kiểm tra" className="plan-info__kind" required
        tooltip={isEdit ? 'Không đổi được loại sau khi tạo kế hoạch.' : undefined}>
        <Segmented<PlanKind>
          block
          disabled={isEdit}
          options={[{ label: 'Định kỳ', value: 'PERIODIC' }, { label: 'Đột xuất', value: 'SURPRISE' }]}
          onChange={(next) => syncTitle(next, periodStart)}
        />
      </Form.Item>
      <Form.Item name="period" label="Kỳ kế hoạch" rules={[{ required: true, message: 'Vui lòng chọn tháng' }]}>
        <DatePicker
          picker="month"
          format="MM/YYYY"
          placeholder="Chọn tháng"
          allowClear={false}
          style={{ width: '100%' }}
          disabledDate={(d) => d.isBefore(dayjs(), 'month')}
          onChange={onPeriodChange}
        />
      </Form.Item>
      <Form.Item name="title" label="Tiêu đề kế hoạch" rules={[{ required: true, message: 'Vui lòng nhập tiêu đề' }]}>
        <Input placeholder="VD: Kiểm tra định kỳ tháng 12/2026" />
      </Form.Item>
      <Form.Item
        name="deadline"
        label="Hạn hoàn thành"
        tooltip="Mọi nhà hàng trong kế hoạch phải được kiểm tra xong trước ngày này; chuyên viên tự sắp lịch đi."
        rules={[{ required: true, message: 'Vui lòng chọn hạn hoàn thành' }]}
      >
        <DatePicker
          format="DD/MM/YYYY"
          placeholder="Chọn ngày phải hoàn thành"
          style={{ width: '100%' }}
          disabledDate={(d) => d.isBefore(dayjs(), 'day') || d.isBefore(periodStart, 'day')}
          presets={[
            { label: 'Cuối tháng của kỳ', value: periodStart.endOf('month') },
            { label: 'Cuối tháng sau kỳ', value: periodStart.add(1, 'month').endOf('month') },
          ]}
        />
      </Form.Item>
      <Form.Item name="notes" label="Mục tiêu / ghi chú" className="plan-info__notes">
        <Input placeholder="VD: Tập trung nhóm VSATTP sau đợt lỗi tháng trước" />
      </Form.Item>
      </div>
    </section>
  )
}
