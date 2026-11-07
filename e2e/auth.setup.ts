import { expect, test as setup } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

const authFile = 'playwright/.auth/user.json';

setup('authenticate seeded user', async ({ page, request }) => {
    const username = process.env['E2E_USERNAME'];
    const password = process.env['E2E_PASSWORD'];
    const apiUrl = process.env['E2E_API_URL'] ?? 'http://localhost:3000/api';

    if (!username || !password) {
        throw new Error('E2E_USERNAME and E2E_PASSWORD must be configured');
    }

    const health = await request.get(`${apiUrl}/health/database`);
    expect(health.ok()).toBeTruthy();

    await page.goto('/login');
    await page.getByLabel('Username').fill(username);
    await page.getByLabel('Password', { exact: true }).fill(password);
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
        page.getByRole('heading', { name: new RegExp(`Welcome back, ${username}`, 'i') }),
    ).toBeVisible();

    await mkdir(dirname(authFile), { recursive: true });
    await page.context().storageState({ path: authFile });
});
