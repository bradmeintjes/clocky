import { expect, test } from '@playwright/test'
import { fakeGoogle } from './fixtures.ts'

test('sign in with Google, then renew an expired token without a prompt', async ({ page, context }) => {
  const google = await fakeGoogle(context)
  await page.goto('./')
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible()
  expect(google.prompts).toEqual(['select_account'])

  await page.goto('./#/settings')
  await expect(page.getByText('me@example.com')).toBeVisible()
  await expect(page.getByText(/Last synced/)).toBeVisible()

  // An hour later the token has expired: opening the app renews it silently.
  await page.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('clocky.token')!)
    localStorage.setItem('clocky.token', JSON.stringify({ ...t, exp: Date.now() - 1 }))
  })
  await page.reload()
  await expect(page.getByText('me@example.com')).toBeVisible()
  expect(google.prompts).toEqual(['select_account', 'none'])
  await expect(page.locator('.authbanner')).toHaveCount(0)
})

test('asks to sign in again when Google needs the person, without looping', async ({ page, context }) => {
  const google = await fakeGoogle(context)
  await page.goto('./')
  await page.getByRole('button', { name: 'Sign in with Google' }).click()
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible()

  google.next = 'interaction_required'
  await page.evaluate(() => {
    const t = JSON.parse(localStorage.getItem('clocky.token')!)
    localStorage.setItem('clocky.token', JSON.stringify({ ...t, exp: Date.now() - 1 }))
  })
  await page.reload()
  await expect(page.locator('.authbanner')).toBeVisible()
  await page.reload()
  await expect(page.locator('.authbanner')).toBeVisible()
  expect(google.prompts).toEqual(['select_account', 'none'])
})
