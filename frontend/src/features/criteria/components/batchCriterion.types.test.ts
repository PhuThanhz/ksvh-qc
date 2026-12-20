import { describe, expect, it } from 'vitest'
import { parsePasted } from './batchCriterion.types'

describe('parsePasted', () => {
  it('đọc đủ 4 cột Excel: nội dung, mức, phương pháp, bằng chứng', () => {
    expect(parsePasted('Sàn bếp khô ráo\t3\tQuan sát khu bếp\tẢnh chụp sàn')).toEqual([
      { name: 'Sàn bếp khô ráo', baseImpact: 3, checkMethod: 'Quan sát khu bếp', evidenceRequired: 'Ảnh chụp sàn' },
    ])
  })

  it('không có cột mức thì các cột sau dồn lên', () => {
    expect(parsePasted('Thùng rác có nắp\tKiểm tra tại chỗ\tẢnh thùng rác')).toEqual([
      { name: 'Thùng rác có nắp', baseImpact: 2, checkMethod: 'Kiểm tra tại chỗ', evidenceRequired: 'Ảnh thùng rác' },
    ])
  })

  it('dán từ Word: mỗi dòng một tiêu chí, tự bỏ số thứ tự và dòng trống', () => {
    expect(parsePasted('1. Đeo thẻ tên\n\n- Rửa tay đúng quy trình')).toEqual([
      { name: 'Đeo thẻ tên', baseImpact: 2, checkMethod: '', evidenceRequired: '' },
      { name: 'Rửa tay đúng quy trình', baseImpact: 2, checkMethod: '', evidenceRequired: '' },
    ])
  })
})
