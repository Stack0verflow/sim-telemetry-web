import { expect, test } from '@playwright/test';
import { backendFixtures } from './fixtures/backend';

test('renders seeded dashboard activity and opens the latest session', async ({ page }) => {
    await page.goto('/dashboard');

    await expect(
        page.getByRole('heading', { name: `Welcome back, ${backendFixtures.user.username}!` }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recent sessions' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Recent setups' })).toBeVisible();
    await expect(page.getByText('E2E Racing').first()).toBeVisible();
    await expect(page.getByText('Test Ring (Grand Prix)').first()).toBeVisible();
    await expect(page.getByText('Test GT3').first()).toBeVisible();

    await page.getByRole('button', { name: /Review session/ }).click();

    await expect(page).toHaveURL(new RegExp(`/session/${backendFixtures.sessions.leaderboard}$`));
    await expect(page.getByRole('heading', { name: 'Session details' })).toBeVisible();
});
