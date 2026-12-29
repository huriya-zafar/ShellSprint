import { test, expect } from '@playwright/test';
test('guests are asked to log in', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page.getByRole('link', { name: 'Go to login' })).toBeVisible();
});
