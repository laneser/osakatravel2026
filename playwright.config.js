import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? 'line' : 'list',
  use: {
    baseURL: 'http://localhost:8000',
    trace: 'on-first-retry',
  },
  webServer: {
    command: 'python3 -m http.server 8000 --directory src',
    url: 'http://localhost:8000/',
    reuseExistingServer: !process.env.CI,
    timeout: 10_000,
  },
  // 只用 chromium — 避免額外下載 WebKit/Firefox
  // 若要改測 Safari 視覺，加回 iPhone 14 後記得 `npx playwright install webkit`
  projects: [
    { name: 'chromium-desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile-chrome',    use: { ...devices['Pixel 7'] } },
  ],
});
