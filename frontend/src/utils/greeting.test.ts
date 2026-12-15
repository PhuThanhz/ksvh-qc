import { describe, expect, it } from 'vitest'
import { cleanDisplayName, dayPartOf, greetingOf } from '@/utils/greeting'

describe('greeting', () => {
  it.each([
    [0, 'Chào buổi tối'],
    [4, 'Chào buổi sáng'],
    [10, 'Chào buổi sáng'],
    [11, 'Chào buổi trưa'],
    [13, 'Chào buổi chiều'],
    [17, 'Chào buổi chiều'],
    [18, 'Chào buổi tối'],
  ])('%i giờ → %s', (hour, expected) => {
    expect(greetingOf(dayPartOf(hour))).toBe(expected)
  })

  it('bỏ ghi chú trong ngoặc của họ tên', () => {
    expect(cleanDisplayName('Nguyễn Văn A (QC)')).toBe('Nguyễn Văn A')
    expect(cleanDisplayName(undefined)).toBe('Người dùng')
  })
})
