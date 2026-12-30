/** Số thập phân kiểu Việt Nam: 93.7 → "93,7". */
export function formatDecimal(value: number, digits = 1): string {
  return value.toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits })
}
