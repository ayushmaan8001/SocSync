import { expect, test, type Page } from '@playwright/test';

test('tenant sees the status and history saved by the manager', async ({ browser }) => {
  const password = process.env.DEMO_ACCOUNT_PASSWORD;
  test.skip(!password, 'Requires seeded demo accounts and running local services.');
  const tenantContext = await browser.newContext();
  const managerContext = await browser.newContext();
  const tenant = await tenantContext.newPage();
  const manager = await managerContext.newPage();
  const title = `Status regression ${Date.now()}`;
  async function signIn(page: Page, role: string) {
    await page.goto('http://localhost:3000');
    await page.getByRole('textbox', { name: 'Email address' }).fill(`${role}@lakeview-residency.demo.socsync.local`);
    await page.getByLabel('Password', { exact: true }).fill(password!);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Complaints', exact: true }).click();
  }
  try {
    await signIn(tenant, 'tenant');
    await tenant.getByRole('button', { name: 'Submit a complaint', exact: true }).first().click();
    await tenant.getByLabel('Subject', { exact: true }).fill(title);
    await tenant.getByLabel('Details', { exact: true }).fill('Synthetic verification of complaint resolution.');
    await tenant.getByRole('button', { name: 'Submit complaint', exact: true }).click();
    await expect(tenant.getByRole('row').filter({ hasText: title })).toBeVisible();
    await signIn(manager, 'manager');
    const row = manager.getByRole('row').filter({ hasText: title });
    await row.getByRole('button', { name: 'Details' }).click();
    await manager.locator('select[name="status"]').selectOption('resolved');
    await manager.getByLabel('Optional resolution note').fill('Resolution confirmed by regression test.');
    const response = manager.waitForResponse(r => r.url().endsWith('/status') && r.request().method() === 'PATCH');
    await manager.getByRole('button', { name: 'Save status', exact: true }).click();
    expect((await response).status()).toBe(200);
    await expect(row).toContainText('resolved');
    await tenant.reload();
    await tenant.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'Complaints', exact: true }).click();
    const tenantRow = tenant.getByRole('row').filter({ hasText: title });
    await expect(tenantRow).toContainText('resolved');
    await tenantRow.getByRole('button', { name: 'Details' }).click();
    await expect(tenant.locator('.history-row').filter({ hasText: 'resolved' })).toBeVisible();
  } finally {
    await tenantContext.close();
    await managerContext.close();
  }
});
