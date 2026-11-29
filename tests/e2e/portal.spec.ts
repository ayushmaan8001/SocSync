import { expect, test } from '@playwright/test';

test('the SocSync logo and sign-in experience render at mobile and desktop widths', async ({ page }) => {
  for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    await page.goto('/');

    const logo = page.getByRole('img', { name: 'SocSync — Society Management Platform' });
    await expect(logo).toBeVisible();
    await expect.poll(() => logo.evaluate((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0)).toBe(true);
    await expect(page.getByRole('heading', { name: 'Sign in to SocSync' })).toBeVisible({ timeout: 15000 });
    await expect(page.getByRole('textbox', { name: 'Email address' })).toBeVisible();
    await expect(page.getByLabel('Password')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  }
});

test('a seeded manager can sign in and reach the society dashboard', async ({ page }) => {
  const password = process.env.DEMO_ACCOUNT_PASSWORD;
  test.skip(!password, 'Set DEMO_ACCOUNT_PASSWORD and seed the local database to run this authenticated flow.');

  await page.goto('/');
  await page.getByRole('textbox', { name: 'Email address' }).fill('manager@lakeview-residency.demo.socsync.local');
  await page.getByLabel('Password').fill(password!);
  await page.getByRole('button', { name: 'Sign in' }).click();

  await expect(page.getByRole('heading', { name: /overview/i })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('complementary').getByText('Lakeview Residency', { exact: true })).toBeVisible();
});
