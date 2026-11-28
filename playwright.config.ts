import { defineConfig, devices } from '@playwright/test'

// Browser tests against the production build (vite preview). Google and Drive are faked
// per test (e2e/fixtures.ts), so nothing leaves the machine.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['github']] : 'list',
  use: {
    baseURL: 'http://localhost:4173/clocky/',
    ...devices['Pixel 7'],
    timezoneId: 'Africa/Johannesburg',
    locale: 'en-US', // dates must still read day first
    serviceWorkers: 'block',
    trace: 'off',
  },
  webServer: {
    command: 'npm run build && npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173/clocky/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
