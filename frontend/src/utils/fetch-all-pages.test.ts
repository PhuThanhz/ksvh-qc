import { describe, expect, it, vi } from 'vitest'
import type { PageResponse } from '@/types/common.types'
import { fetchAllPages } from '@/utils/fetch-all-pages'

const page = (items: number[], totalPages: number) => ({ items, totalPages }) as PageResponse<number>

describe('fetchAllPages', () => {
  it('gom đủ mọi trang theo thứ tự', async () => {
    const load = vi.fn(({ page: p }: { page: number }) => Promise.resolve(page([p * 2, p * 2 + 1], 3)))
    expect(await fetchAllPages(load)).toEqual([0, 1, 2, 3, 4, 5])
    expect(load).toHaveBeenCalledTimes(3)
  })

  it('danh sách rỗng chỉ gọi một lần', async () => {
    const load = vi.fn(() => Promise.resolve(page([], 0)))
    expect(await fetchAllPages(load)).toEqual([])
    expect(load).toHaveBeenCalledTimes(1)
  })
})
