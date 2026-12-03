import { expect, test } from '@playwright/test'
import { loginAs, trackPageErrors } from './helpers/auth'

const MOBILE_CARD_ROUTES = [
  '/admin/plans',
  '/admin/inspections',
  '/admin/findings',
  '/admin/templates',
  '/admin/criteria',
  '/admin/org-units',
  '/admin/users',
  '/admin/employees',
]

test('toàn bộ 8 trang danh sách chính hiển thị dạng thẻ MobileRecordCard chuẩn và không tràn ngang ở 375px', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    locale: 'vi-VN',
  })
  const page = await context.newPage()
  const errors = trackPageErrors(page)

  await loginAs(page, 'admin', 'Admin@123')

  for (const path of MOBILE_CARD_ROUTES) {
    await page.goto(path)
    await expect(page.locator('.mobile-record-card').first()).toBeVisible({ timeout: 10000 })

    const overflow = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    expect(overflow.scrollWidth, `Tràn ngang tại ${path}`).toBeLessThanOrEqual(overflow.innerWidth + 1)
  }

  expect(errors).toEqual([])
  await context.close()
})

test('drawer tạo mẫu phiếu và thanh tab trạng thái hoạt động gọn không tràn ngang trên điện thoại 375px', async ({
  browser,
}) => {
  const context = await browser.newContext({
    viewport: { width: 375, height: 812 },
    locale: 'vi-VN',
  })
  const page = await context.newPage()
  const errors = trackPageErrors(page)

  await loginAs(page, 'admin', 'Admin@123')

  await page.goto('/admin/findings')
  const tabOpen = page.getByRole('tab', { name: /Chờ phản hồi/i })
  await expect(tabOpen).toBeVisible()
  await tabOpen.click()
  await expect(tabOpen).toHaveAttribute('aria-selected', 'true')

  await page.goto('/admin/templates')
  await page.getByRole('button', { name: /Thêm mẫu phiếu|Tạo mẫu phiếu/i }).first().click()
  await expect(page.getByRole('heading', { name: 'Tạo mẫu phiếu kiểm tra' })).toBeVisible()

  const drawerMetrics = await page.evaluate(() => {
    const header = document.querySelector('.detail-drawer .ant-drawer-header')?.getBoundingClientRect()
    const body = document.querySelector('.detail-drawer .ant-drawer-body')?.getBoundingClientRect()
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      headerHeight: header?.height ?? 0,
      bodyHeight: body?.height ?? 0,
    }
  })
  expect(drawerMetrics.scrollWidth).toBeLessThanOrEqual(drawerMetrics.innerWidth + 1)
  expect(drawerMetrics.headerHeight).toBeLessThanOrEqual(160)
  expect(drawerMetrics.bodyHeight).toBeGreaterThanOrEqual(350)

  expect(errors).toEqual([])
  await context.close()
})
