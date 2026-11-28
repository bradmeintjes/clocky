import { expect, test } from '@playwright/test'
import { bar, createProject, startLocal } from './fixtures.ts'

test('first launch offers local-only and remembers the choice', async ({ page }) => {
  await page.goto('./')
  await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue without signing in' }).click()
  await expect(page.getByRole('heading', { name: 'Set up your first project' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Continue without signing in' })).toHaveCount(0)
})

test('start, name, pause and stop a timer from the bottom bar', async ({ page }) => {
  await startLocal(page)
  await createProject(page, 'Website')

  // One tap: no sheet, no toast, the bar appears with a task box.
  await page.getByRole('button', { name: 'Start timer' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.toast')).toHaveCount(0)
  await expect(bar(page).getByText('Website')).toBeVisible()
  await expect(bar(page).getByText('since 08:00')).toBeVisible()
  // The running entry shows only in the bar, and Start gives way to Add time.
  await expect(page.locator('.entry')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Start timer' })).toHaveCount(0)

  // Typing keeps the box open; Enter collapses the bar to the task.
  const task = bar(page).getByRole('textbox', { name: 'Task' })
  await task.fill('Landing page')
  await task.press('Enter')
  await expect(task).toHaveCount(0)
  await expect(bar(page)).toContainText('Website · Landing page')

  // A 30 second break shows as under a minute once stopped.
  await page.clock.fastForward('01:00:00')
  await bar(page).getByRole('button', { name: 'Pause for a break' }).click()
  await expect(bar(page)).toContainText('On break')
  await page.clock.fastForward('00:00:30')
  await bar(page).getByRole('button', { name: 'Resume' }).click()
  await page.clock.fastForward('00:30:00')
  await bar(page).getByRole('button', { name: 'Stop timer' }).click()

  // Stopping opens the note sheet; Done leaves the saved entry in the list.
  const sheet = page.getByRole('dialog', { name: 'Session saved' })
  await expect(sheet).toContainText('Worked 1:30')
  await sheet.locator('#ed-desc').fill('Hero section')
  await sheet.getByRole('button', { name: 'Done' }).click()
  await expect(bar(page)).toHaveCount(0)
  const row = page.locator('.entry')
  await expect(row).toContainText('Landing page')
  await expect(row).toContainText('08:00–09:30')
  await expect(row).toContainText('1 break, < 1 min')
  await expect(row).toContainText('1:30')
})

test('the edit button opens the running entry, and clearing the task reopens the box', async ({ page }) => {
  await startLocal(page)
  await createProject(page, 'Website')
  await page.getByRole('button', { name: 'Start timer' }).click()
  await bar(page).getByRole('textbox', { name: 'Task' }).fill('Landing page')
  await bar(page).getByRole('textbox', { name: 'Task' }).press('Enter')

  await bar(page).getByRole('button', { name: 'Edit running entry' }).click()
  const sheet = page.getByRole('dialog', { name: 'Running entry' })
  await expect(sheet.locator('#ed-task')).toHaveValue('Landing page')
  await sheet.locator('#ed-task').fill('')
  await sheet.getByRole('button', { name: 'Save' }).click()
  await expect(bar(page).getByRole('textbox', { name: 'Task' })).toHaveValue('')
})

test('starting another project asks before stopping the running timer', async ({ page }) => {
  await startLocal(page)
  await createProject(page, 'Website')
  await createProject(page, 'Admin')
  await page.goto('./#/projects')
  await page.getByRole('button', { name: 'Start timer on Website' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.getByRole('button', { name: 'Start timer on Admin' }).click()
  const ask = page.getByRole('dialog', { name: 'Stop Website?' })
  await expect(ask).toContainText('Starting Admin stops it')
  await ask.getByRole('button', { name: 'Cancel' }).click()
  await expect(bar(page)).toContainText('Website')

  await page.getByRole('button', { name: 'Start timer on Admin' }).click()
  await page.getByRole('dialog', { name: 'Stop Website?' }).getByRole('button', { name: 'Stop and start' }).click()
  await expect(bar(page)).toContainText('Admin')
  await expect(page.locator('.toast')).toHaveCount(0)
})

test('Export and Settings open from Projects and lead back', async ({ page }) => {
  await startLocal(page)
  await expect(page.getByRole('navigation', { name: 'Main' }).filter({ visible: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Export' }).click()
  await expect(page.getByRole('heading', { name: 'Export', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Back to projects' }).click()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings', level: 1 })).toBeVisible()
  await page.getByRole('link', { name: 'Back to projects' }).click()
  await expect(page.getByRole('heading', { name: 'Projects', level: 1 })).toBeVisible()
})
