import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 2,
  reporter: 'list',
  timeout: 40000,
  expect: { timeout: 6000, toHaveScreenshot: { maxDiffPixelRatio: 0.005, animations: 'disabled' } },
  use: {
    actionTimeout: 8000,
    baseURL: 'http://127.0.0.1:5187',
    channel: process.env.PW_CHANNEL || 'chrome',
    viewport: { width: 1440, height: 920 },
    timezoneId: 'America/New_York',
    locale: 'en-US',
    reducedMotion: 'reduce',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5187 --strictPort',
    url: 'http://127.0.0.1:5187',
    env: { VITE_MOCK: 'true' },
    reuseExistingServer: false,
  },
})
