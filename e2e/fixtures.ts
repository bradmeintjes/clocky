import { expect, type BrowserContext, type Page } from '@playwright/test'

/** Wed 25 Nov 2026, 08:00 in Johannesburg (the config's time zone). */
export const MORNING = new Date('2026-11-25T08:00:00+02:00')

/** Open the app with a fixed clock and choose local-only on the first-launch screen. */
export async function startLocal(page: Page, time = MORNING) {
  await page.clock.install({ time })
  await page.goto('./')
  await page.getByRole('button', { name: 'Continue without signing in' }).click()
  await expect(page.getByRole('heading', { name: 'Projects' })).toBeVisible()
}

export async function createProject(page: Page, name: string) {
  await page.goto('./#/projects')
  await page.getByRole('button', { name: /New/ }).first().click()
  await page.locator('#pj-name').fill(name)
  await page.getByRole('button', { name: 'Create project' }).click()
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
}

export const bar = (page: Page) => page.locator('.timerbar')

export interface GoogleFake {
  /** What Google answers to the next sign-in: a token, or an error code. */
  next: 'token' | 'interaction_required'
  /** Sign-in requests seen, as their `prompt` parameter. */
  prompts: (string | null)[]
}

/**
 * Fake Google sign-in and Drive. Sign-in answers straight back to the app with a token
 * in the URL fragment, as Google's implicit flow does; Drive starts empty and accepts uploads.
 */
export async function fakeGoogle(context: BrowserContext): Promise<GoogleFake> {
  const g: GoogleFake = { next: 'token', prompts: [] }
  let n = 0
  await context.route('https://accounts.google.com/**', (route) => {
    const q = new URL(route.request().url()).searchParams
    g.prompts.push(q.get('prompt'))
    const frag =
      g.next === 'token'
        ? `access_token=tok${++n}&token_type=Bearer&expires_in=3599&scope=${encodeURIComponent(q.get('scope') ?? '')}&state=${q.get('state')}`
        : `error=${g.next}&state=${q.get('state')}`
    const back = `${q.get('redirect_uri')}#${frag}`
    return route.fulfill({ contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(back)})</script>` })
  })
  await context.route('https://oauth2.googleapis.com/**', (route) => route.fulfill({ status: 200, body: '' }))
  await context.route('https://www.googleapis.com/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.pathname === '/oauth2/v3/userinfo') return route.fulfill({ json: { email: 'me@example.com' } })
    if (url.pathname === '/drive/v3/files' && req.method() === 'GET') return route.fulfill({ json: { files: [] } })
    if (url.pathname.startsWith('/upload/')) {
      return route.fulfill({ json: { id: `f${++n}`, name: 'file', modifiedTime: new Date().toISOString() } })
    }
    return route.fulfill({ status: 404, body: '' })
  })
  return g
}
