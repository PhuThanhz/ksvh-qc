import type { EChartsCoreOption } from 'echarts/core'
import { lazy, Suspense } from 'react'

export interface EChartProps {
  option: EChartsCoreOption
  height: number
  /** Mô tả cho trình đọc màn hình. */
  ariaLabel: string
  /** Bắt sự kiện tương tác biểu đồ (click, v.v.) */
  onEvents?: Record<string, (params: unknown) => void>
}

/** Mất mạng lúc tải thư viện biểu đồ: chỉ báo trong khung này, phần còn lại của trang vẫn dùng được. */
function ChartUnavailable({ height }: EChartProps) {
  return (
    <div style={{ height, display: 'grid', placeItems: 'center', color: 'var(--app-text-secondary)' }}>
      Chưa tải được biểu đồ. Vui lòng tải lại trang.
    </div>
  )
}

// Thư viện vẽ nặng ~170 KB: tải riêng để số liệu và bảng của trang hiện trước
const EChartCanvas = lazy(() =>
  import('@/components/charts/EChartCanvas').then(
    (m) => ({ default: m.EChartCanvas }),
    () => ({ default: ChartUnavailable }),
  ),
)

/** Biểu đồ ECharts. Trong lúc tải thư viện vẫn giữ nguyên chiều cao nên trang không bị giật. */
export function EChart(props: EChartProps) {
  return (
    <Suspense fallback={<div style={{ width: '100%', height: props.height }} />}>
      <EChartCanvas {...props} />
    </Suspense>
  )
}
