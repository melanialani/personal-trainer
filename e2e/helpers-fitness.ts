import { expect, type Locator, type Page } from '@playwright/test';
import { go, readStoredData } from './fixtures';

/** Stored app data (`fitplan:data`), or null when nothing was saved yet. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const readData = (page: Page): Promise<any> => readStoredData(page);

/** Local YYYY-MM-DD for today plus `offset` days (same as the app's todayKey). */
export const dateKey = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Same format as the app's formatDate ("5 Mar 2026"). */
export const displayDate = (key: string) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
};

export const PROFILE = {
  name: 'Tester',
  sex: 'female',
  birthDate: '1990-06-15',
  heightCm: 165,
  activityLevel: 'light',
  goal: 'lose',
  startWeightKg: 70,
  targetWeightKg: 62,
  weeklyRateKg: 0.5,
  macroPreset: 'balanced',
  dietPreference: 'none',
  isHalal: true,
  excludedKeywords: [],
  waterTargetMl: 2000,
  workout: { level: 'beginner', equipment: [], daysPerWeek: 3, minutesPerSession: 45, isCustomSchedule: false, hasMat: true, hasFurniture: true, levelSince: '' },
};

/** Writes data straight to storage (normalizeData fills the rest), then reloads on `route`. */
export const seedData = async (page: Page, data: Record<string, unknown>, route = '/dashboard') => {
  // Wait for the app to finish its (async) first load, or it could set the IndexedDB flag after the seed.
  await go(page, '/');
  // Seed the old storage (localStorage) and drop the IndexedDB flag the first load set, so the app reads the seed.
  await page.evaluate((value) => {
    localStorage.setItem('fitplan:data', JSON.stringify(value));
    localStorage.removeItem('fitplan:storage');
  }, data);
  await page.goto(`#${route}`);
  await page.reload();
  await expect(page.locator('main h1').first()).toBeVisible();
};

/** A profile with no weigh-ins, workouts or plans. */
export const seedProfile = (page: Page, route = '/dashboard', extra: Record<string, unknown> = {}, profile: Record<string, unknown> = {}) =>
  seedData(page, { profile: { ...PROFILE, ...profile }, ...extra }, route);

/** The visible one of several matching elements (desktop / phone variants of the same control). */
export const visible = (locator: Locator) => locator.filter({ visible: true }).first();

export const dialog = (page: Page) => page.getByRole('dialog');

/** The open shared confirm dialog's buttons. */
export const confirmButton = (page: Page, name: string | RegExp) => dialog(page).getByRole('button', { name, exact: typeof name === 'string' });

export const toast = (page: Page, text: string | RegExp) => page.getByText(text).first();

export { go };
