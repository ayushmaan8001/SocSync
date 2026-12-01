import { expect, test, type APIRequestContext } from '@playwright/test';
import { randomBytes } from 'node:crypto';

const base = 'http://localhost:4000/api/v1';

test('people access enforces tenant scope, token consumption and permanent session revocation', async ({ playwright }) => {
  test.setTimeout(90000);
  test.skip(!process.env.DEMO_ACCOUNT_PASSWORD, 'Requires migrated and seeded local services.');
  const contexts: APIRequestContext[] = [];
  async function context() { const c = await playwright.request.newContext(); contexts.push(c); return c; }
  async function login(c: APIRequestContext, email: string, password = process.env.DEMO_ACCOUNT_PASSWORD!) {
    const bootstrap = await (await c.get(`${base}/auth/csrf`)).json();
    const response = await c.post(`${base}/auth/login`, { headers: { 'x-csrf-token': bootstrap.csrfToken }, data: { email, password } });
    expect(response.status()).toBe(201);
    return response.json();
  }
  async function complete(token: string, password: string) {
    const c = await context();
    const bootstrap = await (await c.get(`${base}/auth/csrf`)).json();
    return c.post(`${base}/auth/password-setup`, { headers: { 'x-csrf-token': bootstrap.csrfToken }, data: { token, password } });
  }
  try {
    const manager = await context();
    const auth = await login(manager, 'manager@lakeview-residency.demo.socsync.local');
    const path = `${base}/societies/${auth.user.society.id}/people`;
    const headers = { 'x-csrf-token': auth.csrfToken };
    const anonymous = await context();
    expect((await anonymous.get(path)).status()).toBe(401);
    const owner = await context();
    await login(owner, 'owner@lakeview-residency.demo.socsync.local');
    expect((await owner.get(path)).status()).toBe(403);
    const other = await context();
    const otherAuth = await login(other, 'manager@cedar-gardens.demo.socsync.local');
    expect((await other.get(path)).status()).toBe(403);
    const email = `access-${Date.now()}@example.test`;
    const data = { displayName: 'Synthetic Access Guard', email, role: 'security_guard' };
    expect((await manager.post(path, { data })).status()).toBe(403);
    for (const role of ['manager', 'family_member', 'super_admin']) {
      expect((await manager.post(path, { headers, data: { ...data, role } })).status()).toBe(400);
    }
    const created = await manager.post(path, { headers, data });
    expect(created.status()).toBe(201);
    const result = await created.json();
    expect(typeof result.setupToken).toBe('string');
    const id = result.person.id;
    const itemPath = `${path}/${id}`;
    expect((await manager.post(path, { headers, data })).status()).toBe(409);
    expect((await other.post(`${base}/societies/${otherAuth.user.society.id}/people/${id}/setup-link`, { headers: { 'x-csrf-token': otherAuth.csrfToken } })).status()).toBe(404);
    const password = `Test-${randomBytes(18).toString('hex')}`;
    const replacements = await manager.post(`${itemPath}/setup-link`, { headers });
    expect(replacements.status()).toBe(201);
    const replacement = await replacements.json();
    expect((await complete(result.setupToken, password)).ok()).toBe(false);
    const completions = await Promise.all([complete(replacement.setupToken, password), complete(replacement.setupToken, password)]);
    expect(completions.filter(r => r.ok())).toHaveLength(1);
    const guard = await context();
    await login(guard, email, password);
    expect((await guard.get(path)).status()).toBe(403);
    expect((await manager.post(`${itemPath}/access`, { headers, data: { status: 'suspended' } })).ok()).toBe(true);
    expect((await guard.get(`${base}/auth/session`)).status()).toBe(401);
    expect((await manager.post(`${itemPath}/access`, { headers, data: { status: 'active' } })).ok()).toBe(true);
    expect((await guard.get(`${base}/auth/session`)).status()).toBe(401);
    const fresh = await context();
    await login(fresh, email, password);
    const reset = await manager.post(`${itemPath}/setup-link`, { headers });
    expect(reset.ok()).toBe(true);
    expect((await fresh.get(`${base}/auth/session`)).status()).toBe(401);
    expect((await complete((await reset.json()).setupToken, password)).ok()).toBe(true);
    const finalSession = await context();
    await login(finalSession, email, password);
    expect((await manager.post(`${itemPath}/access`, { headers, data: { status: 'ended' } })).ok()).toBe(true);
    expect((await finalSession.get(`${base}/auth/session`)).status()).toBe(401);
    const list = await (await manager.get(`${path}?limit=100`)).json();
    const managerRow = list.items.find((p: { email: string }) => p.email === auth.user.email);
    expect((await manager.post(`${path}/${managerRow.id}/access`, { headers, data: { status: 'ended' } })).status()).toBe(403);
    const serialized = JSON.stringify(list);
    expect(serialized).not.toContain('passwordHash');
    expect(serialized).not.toContain(replacement.setupToken);
    const activity = await (await manager.get(`${path}/activity`)).json();
    expect(activity.items.length).toBeGreaterThan(0);
  } finally { await Promise.all(contexts.map(c => c.dispose())); }
});
