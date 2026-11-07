import { expect, test } from '@playwright/test';
import { backendFixtures } from './fixtures/backend';

test('renders the seeded session laps and analysis', async ({ page }) => {
    await page.goto(`/session/${backendFixtures.sessions.detail}`);

    await expect(page.getByRole('heading', { name: 'Session details' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Test Ring (Grand Prix)' })).toBeVisible();
    await expect(page.getByText(`${backendFixtures.user.username} (You)`)).toBeVisible();
    await expect(page.getByText('E2E Racing')).toBeVisible();
    await expect(page.getByText('Test GT3')).toBeVisible();
    await expect(page.getByText('Offline E2E Read Only Session')).toBeVisible();

    const analysis = page.getByRole('region', { name: 'Session analysis' });
    await expect(
        analysis
            .getByRole('region', { name: 'Session summary' })
            .getByText('1:31.200', { exact: true }),
    ).toBeVisible();
    await expect(analysis.getByText('Pace Consistency')).toBeVisible();
    await expect(
        analysis.getByText('Brake release is consistent in the final sector.'),
    ).toBeVisible();
    await expect(analysis.getByText('Invalid', { exact: true })).toBeVisible();
});
