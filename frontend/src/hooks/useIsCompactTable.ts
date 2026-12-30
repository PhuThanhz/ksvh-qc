import { Grid } from 'antd'

/** iPad dọc / ngang (dưới 1200px): bảng quản trị rút còn các cột chính. */
export function useIsCompactTable(): boolean {
  return !Grid.useBreakpoint().xl
}
