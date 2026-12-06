import { expect, type Page } from '@playwright/test'

export function trackPageErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('pageerror', (err) => {
    errors.push(`PageError: ${err.message}`)
  })
  return errors
}

export async function loginAs(page: Page, username: string, password: string) {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'KSVH QC' })).toBeVisible()

  await page.locator('input[type="text"], input[name="username"]').first().fill(username)
  await page.locator('input[type="password"]').first().fill(password)
  await page.locator('button[type="submit"]').click()

  await expect(page).not.toHaveURL(/\/login$/, { timeout: 15000 })
}
