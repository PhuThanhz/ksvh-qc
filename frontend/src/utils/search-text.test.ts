import { describe, expect, it } from 'vitest'
import { foldSearchText, matchesSearch } from '@/utils/search-text'

describe('search-text', () => {
  it('bỏ dấu và chữ hoa', () => {
    expect(foldSearchText('  Quản lý Kho Lạnh, Đồ uống ')).toBe('quan ly kho lanh, do uong')
  })

  it('khớp không dấu với chữ có dấu', () => {
    expect(matchesSearch(foldSearchText('kho lanh'), 'Quản lý Kho Lạnh')).toBe(true)
    expect(matchesSearch(foldSearchText('Vệ sinh'), null, 'Ve sinh ATTP')).toBe(true)
    expect(matchesSearch(foldSearchText('pccc'), 'Quầy Bar')).toBe(false)
  })

  it('từ khoá rỗng khớp tất cả', () => {
    expect(matchesSearch('', undefined)).toBe(true)
  })
})
