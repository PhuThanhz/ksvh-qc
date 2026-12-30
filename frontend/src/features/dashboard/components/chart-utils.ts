/** Nhãn trục thời gian: "2026-11" → "T11/26" (tháng), "2026-12-19" → "19/12" (ngày). */
export const monthLabel = (ym: string) => {
  const [y, m, d] = ym.split('-')
  if (d) return `${d}/${m}`
  return `T${Number(m)}/${(y ?? '').slice(2)}`
}

/** Màu mức rủi ro theo vị trí trong bảng phân loại hiện hành. */
export { severityColor as riskColor } from '@/components/charts'

export const formatNumber = (n: number) => n.toLocaleString('vi-VN')
