import { expect, type Page, test } from '@playwright/test';

async function addSetup(page: Page, setupName: string): Promise<void> {
    const placeholder = page.locator('.placeholder-card').first();
    await placeholder.getByRole('button').click();
    await page
        .getByRole('option', {
            name: `${setupName} - E2E - Test Ring - Dry`,
            exact: true,
        })
        .click();
}

test('selects three seeded setups and renders their comparison matrix', async ({ page }) => {
    await page.goto('/setup-comparison');

    await expect(page.getByRole('heading', { name: 'Setup Comparison' })).toBeVisible();

    await addSetup(page, 'E2E Compare A');
    await addSetup(page, 'E2E Compare B');
    await addSetup(page, 'E2E Compare C');

    await expect(page.getByRole('heading', { name: 'E2E Compare A' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'E2E Compare B' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'E2E Compare C' })).toBeVisible();

    await page.getByRole('button', { name: 'View as matrix' }).click();

    const matrix = page.getByRole('region', { name: 'Setup comparison matrix' });
    await expect(matrix.getByRole('columnheader', { name: 'Setting' })).toBeVisible();
    await expect(matrix.getByRole('columnheader', { name: 'A', exact: true })).toBeVisible();
    await expect(matrix.getByRole('columnheader', { name: 'B', exact: true })).toBeVisible();
    await expect(matrix.getByRole('columnheader', { name: 'C', exact: true })).toBeVisible();
    await expect(matrix.getByRole('rowheader', { name: 'Front pressure' })).toBeVisible();
    await expect(matrix.getByRole('rowheader', { name: 'Rear wing' })).toBeVisible();
});
