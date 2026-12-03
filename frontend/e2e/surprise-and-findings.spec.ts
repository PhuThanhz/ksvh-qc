import { expect, test } from '@playwright/test'
import { loginAs, trackPageErrors } from './helpers/auth'

test('mẫu phiếu kiểm tra hiển thị phân loại Định kỳ / Đột xuất và mở được drawer tạo mẫu', async ({ page }) => {
  const errors = trackPageErrors(page)
  await loginAs(page, 'admin', 'Admin@123')

  await page.goto('/admin/templates')
  await expect(page.getByRole('heading', { name: /Mẫu phiếu kiểm tra/i })).toBeVisible()

  await page.getByRole('button', { name: /Thêm mẫu phiếu|Tạo mẫu phiếu/i }).first().click()
  await expect(page.getByRole('heading', { name: 'Tạo mẫu phiếu kiểm tra' })).toBeVisible()
  await expect(page.getByText('Loại kiểm tra')).toBeVisible()
  await expect(page.getByText('Chọn nhóm tiêu chí', { exact: true })).toBeVisible()

  expect(errors).toEqual([])
})

test('trang khắc phục vi phạm hiển thị thanh tab trạng thái kính mờ và chuyển tab mượt', async ({ page }) => {
  const errors = trackPageErrors(page)
  await loginAs(page, 'admin', 'Admin@123')

  await page.goto('/admin/findings')
  const tabAll = page.getByRole('tab', { name: /Tất cả/i })
  const tabOpen = page.getByRole('tab', { name: /Chờ phản hồi/i })

  await expect(tabAll).toBeVisible()
  await expect(tabOpen).toBeVisible()
  await expect(page.locator('.view-tabs__dot').first()).toBeVisible()

  await tabOpen.click()
  await expect(tabOpen).toHaveAttribute('aria-selected', 'true')
  expect(errors).toEqual([])
})

test('chuyên viên KSVH đăng nhập vào giao diện mobile /qc không lỗi', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    locale: 'vi-VN',
  })
  const page = await context.newPage()
  const errors = trackPageErrors(page)

  await loginAs(page, 'inspector', 'Inspector@123')
  await expect(page).toHaveURL(/\/qc/, { timeout: 10000 })
  await expect(page.locator('body')).toContainText(/KSVH|Cần xử lý|Phiếu|Kiểm tra/i)

  expect(errors).toEqual([])
  await context.close()
})
