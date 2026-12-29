import { test, expect } from '@playwright/test';

test('hero labels and section links navigate', async ({ page }) => {
  const label = (name) => page.getByRole('navigation', { name: 'Popular command lessons' }).getByRole('link', { name, exact: true });

  // The floating labels never stop moving, so click with the site's reduced-motion styles.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await label('mkdir').click();
  await expect(page.getByRole('heading', { name: 'mkdir', exact: true })).toBeVisible();
  await page.goto('/');
  await page.getByRole('link', { name: /Mission Mode Complete/ }).click();
  await expect(page.getByRole('heading', { name: 'Mission Mode' })).toBeVisible();

  // With animation on, a label must still work from the keyboard.
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await label('touch').focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'touch', exact: true })).toBeVisible();
});
