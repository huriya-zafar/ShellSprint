import { test, expect } from '@playwright/test';
test('create a folder from the homepage', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'Open the terminal' }).click();
  const input = page.getByRole('textbox', { name: 'Command', exact: true });
  for (const line of ['mkdir lab', 'ls']) { await input.fill(line); await input.press('Enter'); }
  await expect(page.getByRole('log')).toContainText('Documents  Downloads  Projects  lab  welcome.txt');
});
