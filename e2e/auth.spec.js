import { test, expect } from '@playwright/test';
// These checks stop at form validation, so no account is created or contacted.
test('registration form validates input', async ({ page }) => {
  await page.goto('/register');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('alert')).toContainText('Enter your name.');
});
test('guests can log in from the header and still use the terminal', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Log in' }).click();
  await expect(page.getByRole('heading', { name: 'Log in' })).toBeVisible();
  await page.goto('/terminal');
  await expect(page.getByLabel('Command')).toBeVisible();
});
