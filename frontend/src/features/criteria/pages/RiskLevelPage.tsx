import { RiskRulesPage } from '@/features/criteria/pages/RiskRulesPage'

/** Trang gộp Cấu hình rủi ro (mặc định mở tab Thang phân loại M1–M4). */
export function RiskLevelPage() {
  return <RiskRulesPage defaultTab="levels" />
}
