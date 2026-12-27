import { test, expect } from '@playwright/test';
test('save a file with nano and read it back', async ({ page }) => {
  await page.goto('/terminal');
  const input = page.getByLabel('Command');
  await input.fill('nano note.txt');
  await input.press('Enter');
  await page.getByLabel('Editor').fill('saved from nano');
  await page.getByRole('button', { name: 'Save (Ctrl+O)' }).click();
  await page.getByRole('button', { name: 'Exit (Ctrl+X)' }).click();
  await input.fill('cat note.txt');
  await input.press('Enter');
  await expect(page.getByRole('log')).toContainText('saved from nano');
});
