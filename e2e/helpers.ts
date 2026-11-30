import { APIRequestContext, Page, expect } from '@playwright/test';

export const API = (process.env.API_BASE_URL || 'http://127.0.0.1:8000').replace(/\/$/, '');

type RoleName = 'ADMIN' | 'AUDITOR' | 'TECHNICIAN';

export function creds(role: RoleName) {
  const username = process.env[`EVAL_${role}_USERNAME`];
  const password = process.env[`EVAL_${role}_PASSWORD`];
  if (!username || !password) throw new Error(`Set EVAL_${role}_USERNAME and EVAL_${role}_PASSWORD`);
  return { username, password };
}

export async function login(page: Page, role: RoleName) {
  const { username, password } = creds(role);
  await page.goto('/');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByTestId('whoami')).toContainText(username);
}

export async function apiToken(request: APIRequestContext, username: string, password: string) {
  const r = await request.post(`${API}/api/auth/login/`, { data: { username, password } });
  expect(r.ok()).toBeTruthy();
  return (await r.json()).token as string;
}

export const auth = (token: string) => ({ Authorization: `Token ${token}` });

/** Technician API token plus a currently free storage location (tests share one DB). */
export async function freeLocation(request: APIRequestContext, token: string, skip: string[] = []) {
  const r = await request.get(`${API}/api/warehouse/`, { headers: auth(token) });
  const wh = await r.json();
  const cell = wh.cells.find((c: any) => c.kind === 'storage' && !c.occupied && !skip.includes(c.location));
  if (!cell) throw new Error('No free storage location available for the test');
  return cell.location as string;
}

export const uid = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`.toUpperCase();
