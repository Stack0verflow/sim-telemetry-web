import { expect, test } from '@playwright/test';
import { backendFixtures } from './fixtures/backend';

test('renders the seeded setup metadata and configuration', async ({ page }) => {
    await page.goto(`/setup/${backendFixtures.setups.detail}`);

    await expect(page.getByRole('heading', { name: 'Setup details' })).toBeVisible();
    const metadata = page.getByRole('complementary', { name: 'E2E Detail Setup' });
    await expect(metadata.getByText(`${backendFixtures.user.username} (You)`)).toBeVisible();
    await expect(metadata.getByText('E2E Racing')).toBeVisible();
    await expect(metadata.getByText('Test Ring')).toBeVisible();
    await expect(metadata.getByText('Test GT3')).toBeVisible();

    const configuration = page.getByRole('region', { name: 'Setup configuration' });
    await expect(configuration.getByRole('heading', { name: 'E2E Detail Setup' })).toBeVisible();
    await expect(configuration.getByRole('heading', { name: 'Aero' })).toBeVisible();
    await expect(configuration.getByText('Rear wing')).toBeVisible();
    await expect(configuration.getByText('2', { exact: true })).toBeVisible();
});
