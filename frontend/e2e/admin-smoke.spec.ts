import { expect, test } from '@playwright/test'
import { loginAs, trackPageErrors } from './helpers/auth'

const CORE_ADMIN_ROUTES = [
  { path: '/admin', heading: /Tổng quan|Dashboard|Kiểm soát/i },
  { path: '/admin/criteria', heading: /Tiêu chí kiểm soát/i },
  { path: '/admin/templates', heading: /Mẫu phiếu kiểm tra/i },
  { path: '/admin/risk-rules', heading: /Quy tắc|rủi ro/i },
  { path: '/admin/plans', heading: /Kế hoạch kiểm soát vận hành/i },
  { path: '/admin/inspections', heading: /Biên bản|Phiếu kiểm tra/i },
  { path: '/admin/findings', heading: /Khắc phục|điểm không phù hợp/i },
  { path: '/admin/risk-profiles', heading: /Hồ sơ rủi ro/i },
  { path: '/admin/reports', heading: /Báo cáo/i },
  { path: '/admin/roles', heading: /Vai trò/i },
  { path: '/admin/permissions', heading: /Quản lý quyền hạn/i },
]

test('admin có thể đăng nhập và mở toàn bộ các trang quản trị không lỗi runtime', async ({ page }) => {
  const errors = trackPageErrors(page)
  await loginAs(page, 'admin', 'Admin@123')

  for (const route of CORE_ADMIN_ROUTES) {
    await page.goto(route.path)
    await expect(page.getByRole('heading', { name: route.heading }).first()).toBeVisible({ timeout: 10000 })
  }

  expect(errors).toEqual([])
})
