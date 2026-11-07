import { defineConfig, devices } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.e2e' });

const baseURL = process.env['E2E_BASE_URL'] ?? 'http://localhost:4200';
const useExternalWebServer = process.env['E2E_EXTERNAL_WEB_SERVER'] === 'true';

export default defineConfig({
    testDir: './e2e',
    fullyParallel: false,
    forbidOnly: !!process.env['CI'],
    retries: process.env['CI'] ? 2 : 0,
    workers: 1,
    reporter: [['list'], ['html', { open: 'never' }]],
    use: {
        baseURL: baseURL,
        trace: 'retain-on-failure',
        screenshot: 'only-on-failure',
        video: 'retain-on-failure',
    },

    projects: [
        {
            name: 'setup',
            testMatch: /auth\.setup\.ts/,
        },
        {
            name: 'guest-chromium',
            testMatch: /guest\.spec\.ts/,
            use: {
                ...devices['Desktop Chrome'],
                storageState: { cookies: [], origins: [] },
            },
        },
        {
            name: 'chromium',
            testIgnore: [/guest\.spec\.ts/, /auth\.setup\.ts/],
            dependencies: ['setup'],
            use: {
                ...devices['Desktop Chrome'],
                storageState: 'playwright/.auth/user.json',
            },
        },
    ],

    webServer: useExternalWebServer
        ? undefined
        : {
              command: 'pnpm exec ng serve --host 127.0.0.1 --port 4200',
              url: baseURL,
              reuseExistingServer: !process.env['CI'],
              timeout: 120000,
          },
});
