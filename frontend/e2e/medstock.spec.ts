import { expect, test } from '@playwright/test';

test('MedStock end-to-end intelligence, FEFO batch, procurement, reconciliation, and responsive UI', async ({ page }) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') consoleErrors.push(m.text());
  });
  page.on('pageerror', (e) => pageErrors.push(e.message));

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'MedStock Intelligence' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign In to MedStock' }).click();

  await expect(page.getByText('Consumption Forecast & Reorder Recommendations')).toBeVisible();
  await expect(page.getByText('Expiring Batch Alerts')).toBeVisible();

  // 1. Add batch, dispense FEFO, and verify persistence
  await page.getByRole('button', { name: 'Batches & FEFO Dispense' }).click();
  await expect(page.getByText('Receive New Batch / Lot')).toBeVisible();
  const lotCode = `LOT-E2E-${Date.now().toString().slice(-6)}`;
  await page.getByPlaceholder('Lot number (e.g. LOT-AMX-27A)').fill(lotCode);
  await page.getByRole('button', { name: 'Add Lot' }).click();
  await expect(page.getByText('Batch logged successfully.')).toBeVisible();
  await expect(page.getByText(lotCode)).toBeVisible();

  await page.getByLabel('Dispense quantity').fill('3');
  await page.getByRole('button', { name: 'Dispense FEFO' }).click();
  await expect(page.getByText(/FEFO dispensed 3 units/)).toBeVisible();

  // 2. Create, approve, and receive a Purchase Order
  await page.getByRole('button', { name: 'Purchase Approvals' }).click();
  await expect(page.getByText('Create Reorder Request')).toBeVisible();
  const poReason = `E2E reorder ${lotCode}`;
  await page.locator('textarea').fill(poReason);
  await page.getByRole('button', { name: 'Submit for Approval' }).click();
  const poCard = page.locator('div.rounded-lg.border', { hasText: poReason }).first();
  await expect(poCard).toBeVisible();
  await poCard.getByRole('button', { name: 'Approve' }).click();
  await expect(poCard.getByRole('button', { name: 'Receive Shipment' })).toBeVisible();
  await poCard.getByRole('button', { name: 'Receive Shipment' }).click();
  await expect(poCard.getByText('RECEIVED')).toBeVisible();

  // 3. Stock Reconciliation + reload persistence
  await page.getByRole('button', { name: 'Stock Reconciliation' }).click();
  await expect(page.getByText('Physical Stock Reconciliation')).toBeVisible();
  const recReason = `E2E cycle audit ${lotCode}`;
  await page.getByLabel('Physical count').fill('42');
  await page.getByPlaceholder('Variance reason (e.g. damaged vial / cycle audit)').fill(recReason);
  await page.getByRole('button', { name: 'Record Cycle Count' }).click();
  await expect(page.getByText(recReason)).toBeVisible();

  await page.reload();
  await page.getByRole('button', { name: 'Batches & FEFO Dispense' }).click();
  await expect(page.getByText(lotCode)).toBeVisible();

  // 4. Responsive viewports check
  for (const vp of [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    for (const tab of ['Demand & Expiry Intel', 'Batches & FEFO Dispense', 'Purchase Approvals', 'Stock Reconciliation']) {
      await page.getByRole('button', { name: tab }).click();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
      expect(overflow).toBe(false);
    }
    await page.screenshot({ path: `../test-results/remediated-${vp.name}.png`, fullPage: true });
  }

  expect(consoleErrors).toEqual([]);
  expect(pageErrors).toEqual([]);
});
