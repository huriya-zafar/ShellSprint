import { test, expect } from '@playwright/test';

test('homepage and menu fit common phone widths', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [375, 390, 430]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const label = page.getByRole('navigation', { name: 'Popular command lessons' }).getByRole('link', { name: 'mkdir' });
    expect((await label.boundingBox()).height).toBeGreaterThanOrEqual(44);
    await expect(page.getByRole('link', { name: 'Practice Terminal', exact: true })).toBeHidden();
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.getByRole('link', { name: 'Practice Terminal', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Command', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('aria-expanded', 'false');
  }
});
