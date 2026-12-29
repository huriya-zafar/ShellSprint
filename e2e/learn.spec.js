import { test, expect } from '@playwright/test';
test('search, filter and open a lesson', async ({ page }) => {
  await page.goto('/learn');
  await page.getByLabel('Category').selectOption('Text tools');
  await page.getByLabel('Search commands').fill('grep');
  await page.getByRole('link', { name: 'grep', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'grep', exact: true })).toBeVisible();
});
