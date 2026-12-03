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

test('giao diện /qc của chuyên viên thích ứng chuẩn trên PC (3 cột), iPad (2 cột) và điện thoại (1 cột)', async ({
  browser,
}) => {
  const viewports = [
    { name: 'PC', width: 1280, height: 800, expectDesktopNav: true, minGridWidth: 900, minCols: 3 },
    { name: 'iPad', width: 768, height: 1024, expectDesktopNav: true, minGridWidth: 650, minCols: 2 },
    { name: 'Phone', width: 375, height: 812, expectDesktopNav: false, minGridWidth: 300, minCols: 1 },
  ] as const

  for (const vp of viewports) {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      locale: 'vi-VN',
    })
    const page = await context.newPage()
    const errors = trackPageErrors(page)

    await loginAs(page, 'inspector', 'Inspector@123')
    await page.waitForURL(/\/qc/)
    await expect(page.locator('.qc-card-grid').first()).toBeVisible({ timeout: 10000 })

    const desktopNav = page.locator('.qc-shell__desktop-nav')
    const mobileFooter = page.locator('.qc-shell__footer')
    if (vp.expectDesktopNav) {
      await expect(desktopNav, `${vp.name} phải hiển thị top nav`).toBeVisible()
      await expect(mobileFooter, `${vp.name} phải ẩn bottom tab bar`).toBeHidden()
    } else {
      await expect(desktopNav, `${vp.name} phải ẩn top nav`).toBeHidden()
      await expect(mobileFooter, `${vp.name} phải hiển thị bottom tab bar`).toBeVisible()
    }

    const metrics = await page.evaluate(() => {
      const grid = document.querySelector('.qc-card-grid')
      const rect = grid?.getBoundingClientRect()
      const cols = grid ? getComputedStyle(grid).gridTemplateColumns.trim().split(/\s+/).length : 0
      return {
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
        gridWidth: rect?.width ?? 0,
        cols,
      }
    })

    expect(metrics.scrollWidth, `${vp.name} tràn ngang`).toBeLessThanOrEqual(metrics.innerWidth + 1)
    expect(metrics.gridWidth, `${vp.name} bị bó hẹp như cột điện thoại`).toBeGreaterThanOrEqual(vp.minGridWidth)
    expect(metrics.cols, `${vp.name} sai số cột lưới`).toBe(vp.minCols)
    expect(errors).toEqual([])
    await context.close()
  }
})
