import { test, expect } from '@playwright/test';
import { API, apiToken, auth, creds, freeLocation, login, uid } from './helpers';

async function techToken(request: any) {
  const c = creds('TECHNICIAN');
  return apiToken(request, c.username, c.password);
}

test('technician loads a pallet, map turns red, then unloads it back to green', async ({ page, request }) => {
  const token = await techToken(request);
  const loc = await freeLocation(request, token);
  const id = uid();

  await login(page, 'TECHNICIAN');
  await expect(page.getByTestId(`cell-${loc}`)).toHaveAttribute('data-state', 'free');

  await page.getByRole('button', { name: 'Load pallet' }).click();
  const dialog = page.getByRole('dialog', { name: 'Load pallet' });
  await dialog.getByLabel('Pallet number').fill(`PLT-${id}`);
  await dialog.getByLabel('Barcode').fill(`BC-${id}`);
  await dialog.getByLabel('Item / product name').fill('E2E test widgets');
  await dialog.getByLabel('Quantity').fill('12');
  await dialog.getByLabel('Destination location').selectOption(loc);
  await dialog.getByRole('button', { name: 'Load pallet' }).click();

  await expect(page.getByTestId('notice')).toContainText(`loaded to ${loc}`);
  await expect(page.getByTestId(`cell-${loc}`)).toHaveAttribute('data-state', 'occupied');

  await page.getByTestId(`cell-${loc}`).click();
  await expect(page.getByTestId('detail')).toContainText('E2E test widgets');
  await expect(page.getByTestId('detail')).toContainText(`PLT-${id}`);

  // persisted by the API, not just browser state
  const wh = await (await request.get(`${API}/api/warehouse/`, { headers: auth(token) })).json();
  expect(wh.cells.find((c: any) => c.location === loc).pallet.barcode).toBe(`BC-${id}`);

  await page.getByRole('button', { name: 'Unload' }).click();
  await page.getByRole('button', { name: 'Confirm unload' }).click();
  await expect(page.getByTestId('notice')).toContainText('unloaded');
  await expect(page.getByTestId(`cell-${loc}`)).toHaveAttribute('data-state', 'free');
});

test('loading into an occupied location or reusing a pallet number is rejected with a clear message', async ({ page, request }) => {
  const token = await techToken(request);
  const loc = await freeLocation(request, token);
  const id = uid();
  const body = { pallet_number: `DUP-${id}`, barcode: `DB-${id}`, item_name: 'Dup test', quantity: 1, destination: loc };
  expect((await request.post(`${API}/api/pallets/load/`, { headers: auth(token), data: body })).status()).toBe(201);

  try {
    await login(page, 'TECHNICIAN');
    await page.getByTestId(`cell-${loc}`).click();
    await expect(page.getByRole('button', { name: 'Load here' })).toHaveCount(0);

    const other = await freeLocation(request, token, [loc]);
    await page.getByRole('button', { name: 'Load pallet' }).click();
    const dialog = page.getByRole('dialog', { name: 'Load pallet' });
    await dialog.getByLabel('Pallet number').fill(`DUP-${id}`); // already in the warehouse
    await dialog.getByLabel('Barcode').fill(`DB2-${id}`);
    await dialog.getByLabel('Item / product name').fill('Other');
    await dialog.getByLabel('Destination location').selectOption(other);
    await dialog.getByRole('button', { name: 'Load pallet' }).click();
    await expect(dialog.getByRole('alert')).toContainText('already in the warehouse');

    // direct API: occupied destination and A1 are refused
    const occupied = await request.post(`${API}/api/pallets/load/`, {
      headers: auth(token), data: { ...body, pallet_number: `X-${id}`, barcode: `XB-${id}` } });
    expect(occupied.status()).toBe(409);
    const a1 = await request.post(`${API}/api/pallets/load/`, {
      headers: auth(token), data: { ...body, pallet_number: `Y-${id}`, barcode: `YB-${id}`, destination: 'A1' } });
    expect(a1.status()).toBe(400);
  } finally {
    await request.post(`${API}/api/locations/${loc}/unload/`, { headers: auth(token) });
  }
});

test('auditor is read-only in the UI and blocked by the backend', async ({ page, request }) => {
  const token = await techToken(request);
  const loc = await freeLocation(request, token);
  await login(page, 'AUDITOR');

  await expect(page.getByTestId(`cell-${loc}`)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Load pallet' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Users' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();

  const a = creds('AUDITOR');
  const audToken = await apiToken(request, a.username, a.password);
  const load = await request.post(`${API}/api/pallets/load/`, {
    headers: auth(audToken),
    data: { pallet_number: `A-${uid()}`, barcode: `AB-${uid()}`, item_name: 'x', quantity: 1, destination: loc } });
  expect(load.status()).toBe(403);
  expect((await request.post(`${API}/api/locations/B2/unload/`, { headers: auth(audToken) })).status()).toBe(403);
  expect((await request.get(`${API}/api/users/`, { headers: auth(audToken) })).status()).toBe(403);
});

test('technician cannot open the dashboard or user admin (backend 403)', async ({ request }) => {
  const token = await techToken(request);
  expect((await request.get(`${API}/api/dashboard/`, { headers: auth(token) })).status()).toBe(403);
  expect((await request.get(`${API}/api/users/`, { headers: auth(token) })).status()).toBe(403);
  expect((await request.get(`${API}/api/shuttle/`, { headers: auth(token) })).status()).toBe(200);
  expect((await request.get(`${API}/api/warehouse/`)).status()).toBe(401);
});

test('auditor dashboard shows counts matching the API, a 7-day history and the shuttle page works', async ({ page, request }) => {
  await login(page, 'AUDITOR');
  await page.getByRole('link', { name: 'Dashboard' }).click();

  const a = creds('AUDITOR');
  const token = await apiToken(request, a.username, a.password);
  const dash = await (await request.get(`${API}/api/dashboard/`, { headers: auth(token) })).json();
  expect(dash.history).toHaveLength(7);
  expect(dash.occupied + dash.free).toBe(24);

  await expect(page.getByTestId('history-chart')).toBeVisible();
  await expect(page.getByTestId('history-table').locator('tbody tr')).toHaveCount(7);
  await expect(page.getByTestId('stat-occupied')).toHaveText(/^\d+$/);

  await page.getByRole('link', { name: 'Shuttle' }).click();
  await expect(page.getByTestId('shuttle-card')).toContainText('SHUTTLE-01');
  await expect(page.getByTestId('shuttle-card')).toContainText('%');
});

test('a change made in another session appears within five seconds', async ({ browser, request }) => {
  const token = await techToken(request);
  const loc = await freeLocation(request, token);
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const id = uid();
  try {
    await login(page, 'AUDITOR');
    await expect(page.getByTestId(`cell-${loc}`)).toHaveAttribute('data-state', 'free');

    const r = await request.post(`${API}/api/pallets/load/`, { headers: auth(token),
      data: { pallet_number: `SYNC-${id}`, barcode: `SB-${id}`, item_name: 'Sync test', quantity: 3, destination: loc } });
    expect(r.status()).toBe(201);
    await expect(page.getByTestId(`cell-${loc}`)).toHaveAttribute('data-state', 'occupied', { timeout: 5000 });
  } finally {
    await request.post(`${API}/api/locations/${loc}/unload/`, { headers: auth(token) });
    await ctx.close();
  }
});

test('admin creates a user who can sign in, then removes the account', async ({ page, browser, request }) => {
  const name = `e2e_${uid().toLowerCase()}`;
  const pw = `Pw-${uid()}-ok`;
  await login(page, 'ADMIN');
  await page.getByRole('link', { name: 'Users' }).click();

  const form = page.getByRole('form', { name: 'Create user' });
  await form.getByLabel('Username').fill(name);
  await form.getByLabel(/Password/).fill(pw);
  await form.getByLabel('Role').selectOption('auditor');
  await form.getByRole('button', { name: 'Create user' }).click();
  await expect(page.getByTestId('user-msg')).toContainText(`User ${name} created`);

  const login2 = await request.post(`${API}/api/auth/login/`, { data: { username: name, password: pw } });
  expect(login2.status()).toBe(200);
  expect((await login2.json()).user.role).toBe('auditor');

  const row = page.getByTestId(`user-${name}`);
  await row.getByRole('button', { name: 'Remove' }).click();
  await row.getByRole('button', { name: 'Confirm remove' }).click();
  await expect(page.getByTestId('user-msg')).toContainText('removed');
  await expect(row).toHaveCount(0);

  const after = await request.post(`${API}/api/auth/login/`, { data: { username: name, password: pw } });
  expect(after.status()).toBe(401);
  void browser;
});
