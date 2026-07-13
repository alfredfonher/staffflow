import { defineConfig, devices } from '@playwright/test';
import fs from 'node:fs';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { loadWebEnv } = require('./scripts/load-env');

loadWebEnv(__dirname);

const localChromePaths = [
  process.env.GOOGLE_CHROME_BIN,
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/opt/google/chrome/chrome',
].filter(Boolean) as string[];

const useLocalGoogleChrome = localChromePaths.some((chromePath) => fs.existsSync(chromePath));

export default defineConfig({
  testDir: './e2e',

  fullyParallel: false,

  forbidOnly: !!process.env.CI,

  retries: process.env.CI ? 2 : 0,

  workers: 1,

  reporter: 'html',

  use: {
    baseURL: process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${process.env.WEB_PORT || 5000}`,

    trace: 'on-first-retry',

    screenshot: 'only-on-failure',

    video: 'off',
  },

  projects: [
    {
      name: useLocalGoogleChrome ? 'local-google-chrome' : 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        ...(useLocalGoogleChrome ? { channel: 'chrome' } : {}),
      },
    },
  ],

  webServer: [
    {
      command: 'pnpm --dir ../api run setup:e2e && DATABASE_URL="$E2E_DATABASE_URL" pnpm --dir ../api run start:prod',
      url: `http://localhost:${process.env.API_PORT || 5001}/api/v1/health`,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
    {
      command: 'pnpm build && pnpm start',
      url: process.env.NEXT_PUBLIC_APP_URL || `http://localhost:${process.env.WEB_PORT || 5000}`,
      reuseExistingServer: !process.env.CI,
      timeout: 120 * 1000,
    },
  ],
});
