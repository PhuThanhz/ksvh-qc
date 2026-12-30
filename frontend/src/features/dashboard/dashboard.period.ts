import dayjs, { type Dayjs } from 'dayjs'

/** Kỳ thống kê của trang Tổng quan: [from, to] (YYYY-MM-DD, cả hai ngày tính) + nhãn hiển thị. */
export interface DashboardPeriod {
  /** Mã mốc chọn nhanh; undefined khi tự chọn ngày. */
  key?: string
  from: string
  to: string
  /** Tên hiển thị trên nút và tiêu đề, vd "Hôm qua". */
  name: string
  /** Dùng trong câu, vd "hôm qua", "6 tháng qua", "10/02/2026 – 05/04/2026". */
  label: string
}

const ISO = 'YYYY-MM-DD'
const VN = 'DD/MM/YYYY'

/** Kỳ dài nhất cho phép (khớp backend DashboardService.MAX_PERIOD_DAYS). */
export const MAX_PERIOD_DAYS = 1100

interface PeriodPreset {
  key: string
  name: string
  range: (today: Dayjs) => [Dayjs, Dayjs]
}

/** Tuần bắt đầu từ Thứ Hai. */
const monday = (d: Dayjs) => d.subtract((d.day() + 6) % 7, 'day')
/** "N tháng qua" = từ đầu tháng thứ N tính lùi đến hôm nay (khớp mặc định ở backend). */
const lastMonths = (n: number) => (t: Dayjs): [Dayjs, Dayjs] => [t.startOf('month').subtract(n - 1, 'month'), t]

export const PERIOD_PRESETS: readonly PeriodPreset[] = [
  { key: 'today', name: 'Hôm nay', range: (t) => [t, t] },
  { key: 'yesterday', name: 'Hôm qua', range: (t) => [t.subtract(1, 'day'), t.subtract(1, 'day')] },
  { key: 'this-week', name: 'Tuần này', range: (t) => [monday(t), t] },
  { key: 'last-week', name: 'Tuần trước', range: (t) => [monday(t).subtract(7, 'day'), monday(t).subtract(1, 'day')] },
  { key: 'this-month', name: 'Tháng này', range: lastMonths(1) },
  { key: 'last-month', name: 'Tháng trước', range: (t) => [t.startOf('month').subtract(1, 'month'), t.startOf('month').subtract(1, 'day')] },
  { key: '3-months', name: '3 tháng qua', range: lastMonths(3) },
  { key: '6-months', name: '6 tháng qua', range: lastMonths(6) },
  { key: 'this-year', name: 'Năm nay', range: (t) => [t.startOf('year'), t] },
  { key: 'last-year', name: 'Năm trước', range: (t) => [t.startOf('year').subtract(1, 'year'), t.startOf('year').subtract(1, 'day')] },
]

const DEFAULT_KEY = '6-months'

export function presetPeriod(key: string, today: Dayjs = dayjs()): DashboardPeriod | undefined {
  const preset = PERIOD_PRESETS.find((p) => p.key === key)
  if (!preset) return undefined
  const [a, b] = preset.range(today)
  return { key, from: a.format(ISO), to: b.format(ISO), name: preset.name, label: preset.name.toLowerCase() }
}

/** Kỳ tự chọn; chọn ngược ngày thì tự đảo lại. */
export function customPeriod(a: Dayjs, b: Dayjs): DashboardPeriod {
  const [start, end] = a.isAfter(b) ? [b, a] : [a, b]
  return { from: start.format(ISO), to: end.format(ISO), name: 'Tuỳ chọn', label: periodDates(start, end) }
}

/** "19/12/2026" hoặc "14/12/2026 – 20/12/2026". */
export function periodDates(from: Dayjs | string, to: Dayjs | string): string {
  const a = dayjs(from).format(VN)
  const b = dayjs(to).format(VN)
  return a === b ? a : `${a} – ${b}`
}

/** Đọc kỳ từ URL: ?period=yesterday hoặc ?from=2026-12-01&to=2026-12-10. Sai thì về mặc định. */
export function periodFromParams(params: URLSearchParams, today: Dayjs = dayjs()): DashboardPeriod {
  const preset = presetPeriod(params.get('period') ?? '', today)
  if (preset) return preset
  const from = params.get('from') ?? ''
  const to = params.get('to') ?? ''
  const [a, b] = [dayjs(from), dayjs(to)]
  const valid = a.isValid() && b.isValid() && a.format(ISO) === from && b.format(ISO) === to
    && !b.isAfter(today, 'day') && !a.isAfter(b) && b.diff(a, 'day') <= MAX_PERIOD_DAYS
  if (valid) return customPeriod(a, b)
  return presetPeriod(DEFAULT_KEY, today) as DashboardPeriod
}

/** Ghi kỳ vào URL để tải lại trang, bấm Quay lại hay gửi link vẫn giữ đúng kỳ. */
export function periodToParams(period: DashboardPeriod): Record<string, string> {
  return period.key ? { period: period.key } : { from: period.from, to: period.to }
}
