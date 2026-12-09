import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  expect: {
    timeout: 25_000,
  },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: 'http://127.0.0.1:3005',
    trace: 'on-first-retry',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'node ./node_modules/next/dist/bin/next dev --port 3005 --hostname 127.0.0.1',
    url: 'http://127.0.0.1:3005',
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      DATABASE_URL: 'file:./e2e-test.db',
    },
  },
});
