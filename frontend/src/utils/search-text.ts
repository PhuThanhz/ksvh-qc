/** Chuẩn hoá chữ để tìm kiếm: chữ thường, bỏ dấu tiếng Việt (gõ "kho lanh" vẫn ra "Kho Lạnh"). */
export function foldSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
}

/** Có trường nào chứa từ khoá không. `query` phải đã qua foldSearchText; rỗng = khớp tất cả. */
export function matchesSearch(query: string, ...fields: readonly (string | null | undefined)[]): boolean {
  if (!query) return true
  return fields.some((text) => !!text && foldSearchText(text).includes(query))
}
