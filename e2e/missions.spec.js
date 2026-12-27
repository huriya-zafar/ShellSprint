import { test, expect } from '@playwright/test';
test('complete a mission, then reset it', async ({ page }) => {
  await page.goto('/missions/first-file');
  await page.getByRole('button', { name: 'Open Terminal' }).click();
  const input = page.getByLabel('Command');
  await input.fill('touch notes.txt');
  await input.press('Enter');
  await expect(page.getByRole('status')).toHaveText('Mission complete.');
  await page.getByRole('button', { name: 'Reset mission' }).click();
  await expect(page.getByRole('status')).toHaveText('');
});
