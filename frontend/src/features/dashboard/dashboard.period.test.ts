import dayjs from 'dayjs'
import { describe, expect, it } from 'vitest'
import { customPeriod, periodFromParams, periodToParams, presetPeriod } from '@/features/dashboard/dashboard.period'

const SUNDAY = dayjs('2026-12-20')

describe('dashboard.period', () => {
  it.each([
    ['today', '2026-12-20', '2026-12-20'],
    ['yesterday', '2026-12-19', '2026-12-19'],
    ['this-week', '2026-12-14', '2026-12-20'],
    ['last-week', '2026-12-07', '2026-12-13'],
    ['last-month', '2026-11-01', '2026-11-30'],
    ['last-year', '2025-01-01', '2025-12-31'],
  ])('mốc %s', (key, from, to) => {
    expect(presetPeriod(key, SUNDAY)).toMatchObject({ from, to })
  })

  it('ngày đầu năm: hôm qua và tháng trước thuộc năm cũ', () => {
    const newYear = dayjs('2027-01-01')
    expect(presetPeriod('yesterday', newYear)).toMatchObject({ from: '2026-12-31', to: '2026-12-31' })
    expect(presetPeriod('last-month', newYear)).toMatchObject({ from: '2026-12-01', to: '2026-12-31' })
  })

  it('kỳ tự chọn: đảo ngày ngược, ghi và đọc lại từ URL', () => {
    const period = customPeriod(dayjs('2026-12-10'), dayjs('2026-12-01'))
    expect(period).toMatchObject({ from: '2026-12-01', to: '2026-12-10' })
    expect(periodFromParams(new URLSearchParams(periodToParams(period)), SUNDAY)).toEqual(period)
  })

  it.each(['from=2026-13-40&to=2026-12-01', 'from=2026-12-01&to=2027-01-05', 'period=abc', ''])('URL sai "%s" về mặc định', (q) => {
    expect(periodFromParams(new URLSearchParams(q), SUNDAY).key).toBe('6-months')
  })
})
