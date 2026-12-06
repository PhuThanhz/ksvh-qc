import { describe, expect, it } from 'vitest'
import {
  nextSequentialCode,
  stripVietnamese,
  toAcronym,
  toUpperSnakeCode,
  uniqueAcronymCode,
} from '@/utils/auto-code'

describe('utils/auto-code', () => {
  it('chuẩn hoá tiếng Việt và tạo từ viết tắt', () => {
    expect(stripVietnamese('Đánh giá vệ sinh khu bếp')).toBe('DANH GIA VE SINH KHU BEP')
    expect(toAcronym('Vệ sinh khu bếp')).toBe('VSKB')
    expect(toUpperSnakeCode('Giám sát vận hành', 'KSVH')).toBe('KSVH_GIAM_SAT_VAN_HANH')
  })

  it('sinh mã tuần tự kế tiếp và tránh trùng mã viết tắt', () => {
    expect(nextSequentialCode('TPL', ['TPL-01', 'TPL-04', 'TPL-02'])).toBe('TPL-05')
    expect(nextSequentialCode('KSVH_ROLE', ['KSVH_ROLE_01'], 2, '_')).toBe('KSVH_ROLE_02')
    expect(uniqueAcronymCode('An toàn thực phẩm', ['TC-ATTP'], 'TC')).toBe('TC-ATTP-02')
  })
})
