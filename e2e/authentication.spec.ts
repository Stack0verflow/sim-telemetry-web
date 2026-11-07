import { expect, test } from '@playwright/test';

test('redirects authenticated users away from guest-only routes', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/dashboard$/);

    await page.goto('/signup');
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(page.getByRole('heading', { name: /Welcome back, e2e-driver!/ })).toBeVisible();
});

test.describe('logout with an isolated browser session', () => {
    test.use({ storageState: { cookies: [], origins: [] } });

    test('logs out and prevents further access to protected routes', async ({ page }) => {
        const username = process.env['E2E_USERNAME'];
        const password = process.env['E2E_PASSWORD'];

        if (!username || !password) {
            throw new Error('E2E_USERNAME and E2E_PASSWORD must be configured');
        }

        await page.goto('/login');
        await page.getByLabel('Username').fill(username);
        await page.getByLabel('Password', { exact: true }).fill(password);
        await page.getByRole('button', { name: 'Log in' }).click();
        await expect(page).toHaveURL(/\/dashboard$/);

        await page.goto('/account');
        await page.getByRole('button', { name: 'Logout' }).click();

        const dialog = page.getByRole('dialog', { name: 'Log out from profile' });
        await expect(dialog).toContainText('Are you sure you want to log out from your profile?');
        await dialog.getByRole('button', { name: 'Yes' }).click();

        await expect(page).toHaveURL(/\/login$/);

        await page.goto('/account');
        await expect(page).toHaveURL(/\/login$/);
    });
});
