import { describe, expect, it } from 'vitest'
import { computeScreenGap } from './screen-gap'

describe('computeScreenGap', () => {
  it('iPhone báo thiếu đúng thanh trạng thái: nhận ra phần hụt', () => {
    expect(computeScreenGap({ screenHeight: 852, innerHeight: 798, safeTop: 59 })).toBe(54)
  })

  it('báo đủ chiều cao, hoặc iOS tự vẽ thanh trạng thái: bỏ qua', () => {
    expect(computeScreenGap({ screenHeight: 852, innerHeight: 852, safeTop: 59 })).toBe(0)
    expect(computeScreenGap({ screenHeight: 852, innerHeight: 798, safeTop: 0 })).toBe(0)
  })

  it('hụt nhiều do bàn phím hoặc chia đôi màn hình: bỏ qua', () => {
    expect(computeScreenGap({ screenHeight: 852, innerHeight: 500, safeTop: 59 })).toBe(0)
  })
})
