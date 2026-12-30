import type { TableProps } from 'antd'
import type { ReactNode } from 'react'

type Columns<T> = NonNullable<TableProps<T>['columns']>

export interface CompactTable<T> {
  /** `key` của cột chính: rộng theo chỗ còn lại, mang thêm dòng phụ. */
  main: string
  /** `key` các cột ẩn đi; thông tin cần thiết đưa vào dòng phụ. */
  hide: readonly string[]
  sub?: (row: T) => ReactNode
  /** Bề rộng riêng cho màn hẹp, nếu khác bản đầy đủ. */
  widths?: Readonly<Record<string, number>>
}

/** Bề rộng tối thiểu của bảng gọn: vừa iPad dọc nhỏ nhất (768px) nên không phải kéo ngang. */
export const COMPACT_TABLE_WIDTH = 720

/** Rút bảng xuống các cột chính cho iPad, để cột nội dung không bị cột Thao tác ghim phải che. */
export function toCompactColumns<T>(columns: Columns<T>, { main, hide, sub, widths }: CompactTable<T>): Columns<T> {
  return columns
    .filter((column) => !hide.includes(String(column.key)))
    .map((column) => {
      const key = String(column.key)
      if (key !== main) return widths?.[key] ? { ...column, width: widths[key] } : column
      const render = column.render
      return {
        ...column,
        width: undefined,
        render: (value: unknown, row: T, index: number) => (
          <>
            {render ? (render(value, row, index) as ReactNode) : (value as ReactNode)}
            {sub && <div className="plan-cell-sub">{sub(row)}</div>}
          </>
        ),
      }
    })
}
