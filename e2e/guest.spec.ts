import { expect, test } from '@playwright/test';

test('redirects a guest from dashboard to login', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Log in to Sim Telemetry' })).toBeVisible();
});

test('shows the backend error for invalid credentials', async ({ page }) => {
    await page.goto('/login');

    await page.getByLabel('Username').fill('e2e-driver');
    await page.getByLabel('Password', { exact: true }).fill('WrongPass1!');
    await page.getByRole('button', { name: 'Log in' }).click();

    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByText('Invalid username or password', { exact: true })).toBeVisible();
});
