import { expect, test } from '@playwright/test';
import { backendFixtures } from './fixtures/backend';

test('favorites the dedicated setup', async ({ page }) => {
    await page.goto(`/setup/${backendFixtures.setups.favorite}`);

    const favoriteButton = page.getByTitle('Add to favorites');
    await expect(favoriteButton).toBeVisible();
    await favoriteButton.click();

    await expect(page.getByTitle('Remove from favorites')).toBeVisible();
});

test('makes the dedicated private setup public', async ({ page }) => {
    await page.goto(`/setup/${backendFixtures.setups.visibility}`);

    const visibilityButton = page.getByRole('button', { name: 'Make setup public' });
    await expect(visibilityButton).toBeVisible();
    await visibilityButton.click();

    const dialog = page.getByRole('dialog', { name: 'Change setup visibility' });
    await expect(dialog).toContainText('change the visibility to public');
    await dialog.getByRole('button', { name: 'Change' }).click();

    await expect(page.getByRole('button', { name: 'Make setup private' })).toBeVisible();
});

test('deletes the dedicated setup and returns to the Setup Hub', async ({ page }) => {
    await page.goto(`/setup/${backendFixtures.setups.deletion}`);
    await page.getByTitle('Delete setup').click();

    const dialog = page.getByRole('dialog', { name: 'Delete setup' });
    await expect(dialog).toContainText('E2E Deletion Setup');
    await dialog.getByRole('button', { name: 'Delete' }).click();

    await expect(page).toHaveURL(/\/setups$/);
    await expect(page.getByText('Setup deleted successfully', { exact: true })).toBeVisible();
});
