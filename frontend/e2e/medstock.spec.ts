import { expect, test } from '@playwright/test';

test('MedStock end-to-end intelligence, FEFO batch, and procurement flow', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'MedStock Intelligence' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign In to MedStock' }).click();

  await expect(page.getByText('Consumption Forecast & Reorder Recommendations')).toBeVisible();
  await expect(page.getByText('Expiring Batch Alerts')).toBeVisible();

  await page.getByRole('button', { name: 'Batches & FEFO Dispense' }).click();
  await expect(page.getByText('Receive New Batch / Lot')).toBeVisible();

  await page.getByRole('button', { name: 'Purchase Approvals' }).click();
  await expect(page.getByText('Create Reorder Request')).toBeVisible();

  await page.getByRole('button', { name: 'Stock Reconciliation' }).click();
  await expect(page.getByText('Physical Stock Reconciliation')).toBeVisible();
});
