import type { TableProps } from 'antd'
import type { ColumnType, SorterResult } from 'antd/es/table/interface'

type Value = string | number | boolean | null | undefined | readonly unknown[]

const collator = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' })

/** So sánh hai giá trị ô: số theo độ lớn, chữ theo bảng chữ cái tiếng Việt, danh sách theo số phần tử, trống xếp trước. */
export function compareValues(a: Value, b: Value): number {
  if (a == null || b == null) return Number(a != null) - Number(b != null)
  if (Array.isArray(a) && Array.isArray(b)) return a.length - b.length
  if (typeof a === 'string' && typeof b === 'string') return collator.compare(a, b)
  return Number(a) - Number(b)
}

/**
 * Thêm nút sắp xếp cho bảng đã tải đủ dữ liệu (không phân trang phía server).
 * Cột có `dataIndex` sắp xếp theo chính trường đó; cột ghép nhiều trường khai báo giá trị trong `values` theo `key` hoặc `dataIndex`.
 */
export function withClientSort<T extends object>(
  columns: NonNullable<TableProps<T>['columns']>,
  values: Record<string, (row: T) => Value> = {},
): NonNullable<TableProps<T>['columns']> {
  return columns.map((column) => {
    const { key, dataIndex } = column as ColumnType<T>
    const field = typeof dataIndex === 'string' ? dataIndex : undefined
    const value = values[String(key ?? field)] ?? (field ? (row: T) => (row as Record<string, Value>)[field] : undefined)
    if (!value) return column
    return { ...column, sorter: (a: T, b: T) => compareValues(value(a), value(b)) }
  })
}

/** Tham số `sort` gửi lên API từ lựa chọn của người dùng ở đầu cột; chưa chọn thì undefined (server dùng thứ tự mặc định). */
export function toSortParam<T>(sorter: SorterResult<T> | SorterResult<T>[]): string | undefined {
  const s = Array.isArray(sorter) ? sorter[0] : sorter
  return s?.order ? `${String(s.columnKey ?? s.field)},${s.order === 'ascend' ? 'asc' : 'desc'}` : undefined
}
