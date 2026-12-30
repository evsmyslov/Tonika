import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests',
  retries: 0,
  timeout: 25000,
  workers: 2,
  use: {
    baseURL: 'http://127.0.0.1:4190',
    channel: process.platform === 'win32' ? 'chrome' : undefined,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'pnpm exec vite preview --host 127.0.0.1 --port 4190 --strictPort --bypass-lock',
    url: 'http://127.0.0.1:4190',
    reuseExistingServer: false,
  },
})
