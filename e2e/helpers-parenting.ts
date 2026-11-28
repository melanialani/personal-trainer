import { expect, type Locator, type Page } from '@playwright/test';
import { readStoredData } from './fixtures';

/** Local date key (YYYY-MM-DD), same as the app's `todayKey()`. */
export const dateKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const today = () => dateKey(new Date());

export const daysFromToday = (days: number) => {
  const now = new Date();
  return dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days));
};

/** A birth date `months` completed months ago (plus a few days, so the completed-month count is exact). */
export const monthsAgo = (months: number) => {
  const now = new Date();
  return dateKey(new Date(now.getFullYear(), now.getMonth() - months, now.getDate() - 5));
};

export interface SeedChild {
  id: string;
  name: string;
  sex: 'female' | 'male';
  birthDate: string;
  measurements?: unknown[];
  vaccines?: Record<string, string>;
  supplements?: unknown[];
  milestones?: Record<string, string>;
}

export const child = (c: SeedChild) => ({ measurements: [], vaccines: {}, supplements: [], milestones: {}, ...c });

/**
 * Seeds `fitplan:data` before the app boots, once per test (a reload keeps what the test changed).
 * Partial data is fine: `normalizeData` fills every missing field with its default.
 */
export const seed = async (page: Page, data: Record<string, unknown>) => {
  await page.addInitScript((value) => {
    if (sessionStorage.getItem('e2e:seeded')) return;
    localStorage.setItem('fitplan:data', JSON.stringify({ version: 1, ...value }));
    sessionStorage.setItem('e2e:seeded', '1');
  }, data);
};

export const seedChildren = (page: Page, children: SeedChild[], activeChildId = '') =>
  seed(page, { parenting: { children: children.map(child), activeChildId } });

/** Saved app data (null when the app has not written anything yet). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const stored = async (page: Page): Promise<any> => readStoredData(page);

/** Saved children ([] when nothing is stored yet; dev StrictMode may write the defaults on load). */
export const storedChildren = async (page: Page) => (await stored(page))?.parenting?.children ?? [];

/** Saved Bible notes ({} when nothing is stored yet). */
export const storedNotes = async (page: Page) => (await stored(page))?.bible?.notes ?? {};

/** Formats a date key in the browser exactly like `lib/date` `formatDate` / `formatLongDate`. */
export const formatInBrowser = (page: Page, key: string, long = false) =>
  page.evaluate(
    ({ key, long }) => {
      const [y, m, d] = key.split('-').map(Number);
      const options: Intl.DateTimeFormatOptions = long
        ? { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }
        : { day: 'numeric', month: 'short', year: 'numeric' };
      return new Date(y, m - 1, d).toLocaleDateString('en-GB', options);
    },
    { key, long },
  );

/** The open modal whose content contains `text` (several can be open: a form plus its confirm dialog). */
export const dialog = (page: Page, text: string | RegExp): Locator => page.getByRole('dialog').filter({ hasText: text });

export const confirmDialog = (page: Page) => dialog(page, 'Delete item?');

/** A `Card` (section) by its title. */
export const card = (page: Page, title: string | RegExp): Locator =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: title, exact: typeof title === 'string' }) });

export const toast = (page: Page, text: string) => page.getByText(text, { exact: true }).last();

/** A `Chip` / `Segmented` / `Tabs` button is active when it carries the accent border or raised background. */
export const expectChipActive = async (locator: Locator, isActive = true) => {
  if (isActive) await expect(locator).toHaveClass(/(^|\s)border-brand-500(\s|$)/);
  else await expect(locator).not.toHaveClass(/(^|\s)border-brand-500(\s|$)/);
};

export const expectTabActive = async (locator: Locator, isActive = true) => {
  if (isActive) await expect(locator).toHaveClass(/(^|\s)bg-raised(\s|$)/);
  else await expect(locator).not.toHaveClass(/(^|\s)bg-raised(\s|$)/);
};
