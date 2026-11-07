import { expect, test } from '@playwright/test';
import { backendFixtures } from './fixtures/backend';

test('restores the seeded category and renders ranked drivers', async ({ page }) => {
    const params = new URLSearchParams({
        game: '00000000-0000-4e2e-8000-000000000010',
        layout: '00000000-0000-4e2e-8000-000000000021',
        class: 'GT3',
        conditions: 'Dry',
        page: '1',
    });

    await page.goto(`/leaderboards?${params.toString()}`);

    await expect(page.getByRole('heading', { name: 'Fastest Lap Leaderboards' })).toBeVisible();
    await expect(page.getByText('E2E Racing | Test Ring - Grand Prix | GT3 | Dry')).toBeVisible();
    await expect(page.getByText('1-2 of 2 drivers')).toBeVisible();

    const rivalRow = page.getByRole('row').filter({ hasText: 'e2e-rival' });
    await expect(rivalRow).toContainText('1');
    await expect(rivalRow).toContainText('Test GT3');
    await expect(rivalRow).toContainText('1:30.250');
    await expect(rivalRow.getByRole('link', { name: 'View session' })).toHaveAttribute(
        'href',
        `/session/${backendFixtures.sessions.rivalLeaderboard}`,
    );

    const driverRow = page.getByRole('row').filter({ hasText: backendFixtures.user.username });
    await expect(driverRow).toContainText('2');
    await expect(driverRow).toContainText('1:30.800');
    await expect(driverRow.getByRole('link', { name: 'View session' })).toHaveAttribute(
        'href',
        `/session/${backendFixtures.sessions.leaderboard}`,
    );
});
