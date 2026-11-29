import { expect, type Locator, type Page } from '@playwright/test';
import { readStoredData } from './fixtures';

/** Local date helpers (same format as src/lib/date.ts; the browser and the runner share the time zone). */
const pad2 = (value: number) => String(value).padStart(2, '0');
export const toDateKey = (date: Date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
export const todayKey = () => toDateKey(new Date());
export const addDays = (key: string, days: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + days));
};
/** "YYYY-MM-DDTHH:mm" local, `hoursAgo` hours before now (negative = in the future). */
export const dateTimeKey = (hoursAgo: number) => {
  const date = new Date(Date.now() - hoursAgo * 3_600_000);
  return `${toDateKey(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
};
/** "28 Nov 2026" like formatDate in src/lib/date.ts. */
export const formatDate = (key: string, options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', options);
};

export const PROFILE = {
  name: 'Tester',
  sex: 'female',
  birthDate: '1994-05-12',
  heightCm: 160,
  activityLevel: 'light',
  goal: 'lose',
  startWeightKg: 68,
  targetWeightKg: 58,
  weeklyRateKg: 0.5,
  macroPreset: 'high_protein',
  dietPreference: 'none',
  isHalal: true,
  excludedKeywords: [],
  waterTargetMl: 2000,
  workout: { level: 'beginner', equipment: [], daysPerWeek: 3, minutesPerSession: 45, isCustomSchedule: false, hasMat: true, hasFurniture: true, levelSince: '' },
};

export type Data = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/**
 * Seeds `fitplan:data` once per test (before the app boots). Later reloads keep whatever the app saved.
 * Pass `profile: null` to start without a profile.
 */
export const seed = async (page: Page, patch: Data = {}) => {
  const weights = patch.profile === null ? [] : [{ id: 'w1', date: todayKey(), weightKg: 68 }];
  const data = { version: 1, profile: PROFILE, weights, ...patch };
  await page.addInitScript((value) => {
    if (sessionStorage.getItem('e2e-seeded')) return;
    sessionStorage.setItem('e2e-seeded', '1');
    localStorage.setItem('fitplan:data', value);
  }, JSON.stringify(data));
};

export const stored = (page: Page): Promise<Data> => readStoredData(page);

/** A food log entry as createFoodLogEntry builds it. */
export const logEntry = (id: string, date: string, meal: string, food: { id: string; name: string; label: string; kcal: number }, servings = 1) => ({
  id,
  date,
  meal,
  foodId: food.id,
  name: food.name,
  servings,
  servingLabel: food.label,
  kcal: food.kcal * servings,
  protein: 1,
  carbs: 1,
  fat: 1,
});

export const OATMEAL = { id: 'oatmeal', name: 'Oatmeal (masak dengan air)', label: '40 g oat kering', kcal: 150 };
export const BANANA = { id: 'banana', name: 'Pisang ambon', label: '1 buah sedang', kcal: 105 };
export const EGG = { id: 'egg-boiled', name: 'Telur rebus', label: '1 butir', kcal: 78 };

/** The Card (section) whose title is exactly `title`. */
export const card = (page: Page, title: string): Locator =>
  page.locator('main section').filter({ has: page.getByRole('heading', { name: title, exact: true }) });

/** The topmost open dialog containing `text`. */
export const dialog = (page: Page, text: string | RegExp): Locator => page.getByRole('dialog').filter({ hasText: text });

export const toast = (page: Page, text: string | RegExp): Locator => page.getByRole('status').filter({ hasText: text });

/** Answers the shared confirm dialog ("Delete item?" etc.). */
export const answerConfirm = async (page: Page, title: string, button: 'Cancel' | string) => {
  const confirm = dialog(page, title);
  await expect(confirm).toBeVisible();
  await confirm.getByRole('button', { name: button, exact: true }).click();
  await expect(confirm).toBeHidden();
};
