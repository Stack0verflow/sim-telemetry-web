import { expect, test } from '@playwright/test';
import { backendFixtures } from './fixtures/backend';

test('makes the dedicated private session public', async ({ page }) => {
    await page.goto(`/session/${backendFixtures.sessions.visibility}`);

    const visibilityButton = page.getByRole('button', { name: 'Make session public' });
    await expect(visibilityButton).toBeVisible();
    await visibilityButton.click();

    const dialog = page.getByRole('dialog', { name: 'Change session visibility' });
    await expect(dialog).toContainText('make this session public');
    await dialog.getByRole('button', { name: 'Change' }).click();

    await expect(page.getByText('Session visibility updated', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Make session private' })).toBeVisible();
});

test('deletes the dedicated session and returns to My Sessions', async ({ page }) => {
    await page.goto(`/session/${backendFixtures.sessions.deletion}`);
    await page.getByRole('button', { name: 'Delete session' }).click();

    const dialog = page.getByRole('dialog', { name: 'Delete session' });
    await expect(dialog).toContainText('This action cannot be undone.');
    await dialog.getByRole('button', { name: 'Delete' }).click();

    await expect(page).toHaveURL(/\/my-sessions$/);
    await expect(page.getByText('Session deleted successfully', { exact: true })).toBeVisible();
});
