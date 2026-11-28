import { expect, test, type Page } from '@playwright/test'
import { createProject, startLocal } from './fixtures.ts'

async function addTime(page: Page, task: string, start: string, end: string) {
  await page.getByRole('button', { name: 'Add time' }).click()
  const sheet = page.getByRole('dialog', { name: 'Add time' })
  await sheet.locator('#ed-task').fill(task)
  await sheet.locator('#ed-start').fill(start)
  await sheet.locator('#ed-end').fill(end)
  await sheet.getByRole('button', { name: 'Add entry' }).click()
  await expect(sheet).toHaveCount(0)
}

test('add, edit and delete an entry by hand', async ({ page }) => {
  await startLocal(page)
  await createProject(page, 'Website')

  await addTime(page, 'Design review', '06:00', '07:30')
  const row = page.locator('.entry', { hasText: 'Design review' })
  await expect(row).toContainText('06:00–07:30')
  await expect(row).toContainText('Manual')
  await expect(page.locator('.dsep')).toContainText('Today')
  await expect(page.locator('.phead')).toContainText('1:30 this week')

  // The form reads Task, Tags, Description, Attachments, Time, Project; dates day first.
  await row.click()
  const sheet = page.getByRole('dialog', { name: 'Edit entry' })
  const labels = await sheet.locator('label[for="ed-task"], label[for="ed-tags"], label[for="ed-desc"], label[for="ed-date"], label[for="ed-proj"]').allTextContents()
  expect(labels.map((l) => l.trim())).toEqual(['Task', 'Tags', 'Description', 'Date', 'Project'])
  await expect(sheet.locator('.date')).toHaveText('Wed 25 Nov')
  await sheet.locator('#ed-end').fill('08:00')
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(row).toContainText('06:00–08:00')
  await expect(row).toContainText('2:00')

  // Delete, then undo from the toast.
  await row.click()
  await page.getByRole('button', { name: 'Delete entry' }).click()
  await expect(page.locator('.entry')).toHaveCount(0)
  await page.locator('.toast').getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('.entry', { hasText: 'Design review' })).toBeVisible()
})

test('rejects an end before the start on the same day', async ({ page }) => {
  await startLocal(page)
  await createProject(page, 'Website')
  await page.getByRole('button', { name: 'Add time' }).click()
  const sheet = page.getByRole('dialog', { name: 'Add time' })
  await sheet.locator('#ed-start').fill('07:00')
  await sheet.locator('#ed-end').fill('7')
  await sheet.getByRole('button', { name: 'Add entry' }).click()
  await expect(sheet.getByRole('alert')).toBeVisible()
})

test('export previews only days with time and downloads CSV and Excel', async ({ page }) => {
  await startLocal(page)
  await createProject(page, 'Website')
  await addTime(page, 'Design review', '06:00', '07:30')

  await page.goto('./#/export')
  const preview = page.locator('table')
  await expect(preview).toContainText('Wed 25 Nov')
  await expect(preview.locator('tbody tr')).toHaveCount(1)
  await expect(preview).toContainText('1:30')

  const [csv] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download CSV' }).click()])
  expect(csv.suggestedFilename()).toMatch(/\.csv$/)
  const text = await (await csv.createReadStream()).toArray().then((c) => Buffer.concat(c).toString('utf8'))
  expect(text).toContain('Design review')
  expect(text).toContain('1:30')

  const [xlsx] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download Excel' }).click()])
  expect(xlsx.suggestedFilename()).toMatch(/\.xlsx$/)
})
