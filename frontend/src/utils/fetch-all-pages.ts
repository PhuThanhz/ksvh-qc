import type { PageResponse } from '@/types/common.types'

/** Cỡ trang lớn nhất server cho phép (spring.data.web.pageable.max-page-size). */
const MAX_PAGE_SIZE = 100

/** Tải hết các trang của một danh sách, vd để xuất file đủ mọi dòng khớp bộ lọc chứ không chỉ trang đang xem. */
export async function fetchAllPages<T>(load: (page: { page: number; size: number }) => Promise<PageResponse<T>>): Promise<T[]> {
  const items: T[] = []
  for (let page = 0; ; page += 1) {
    const result = await load({ page, size: MAX_PAGE_SIZE })
    items.push(...result.items)
    if (page + 1 >= result.totalPages) return items
  }
}
