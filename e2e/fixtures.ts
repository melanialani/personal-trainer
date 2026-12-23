import { test as base, expect, type BrowserContext, type Page } from '@playwright/test';

/** Every route the app serves (keep in sync with src/App.tsx). */
export const ROUTES = [
  '/',
  '/dashboard',
  '/diary',
  '/lookup',
  '/meal-plan',
  '/workouts',
  '/weight',
  '/medicine',
  '/fasting',
  '/cycle',
  '/journal',
  '/journal/history',
  '/diet-guide',
  '/children',
  '/development',
  '/immunization',
  '/growth',
  '/bible',
  '/readings',
  '/prayers',
  '/rosary',
  '/finance',
  '/finance/emergency',
  '/finance/invest',
  '/finance/gold',
  '/finance/guide',
  '/home/electricity',
  '/bmi',
  '/profile',
  '/settings',
];

/** Hosts the tests may reach: only the local Vite server. */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Aborts every request that leaves the local dev server (gold price, exchange rate, Open Food Facts, fonts,
 * exercise thumbnails, …), so a run gives the same result with or without internet. A test that needs one of those
 * answers mocks it with `page.route(...)`, which takes precedence over this context route.
 * Contexts made with `browser.newContext()` must call this themselves.
 */
export const blockExternalRequests = async (context: BrowserContext) => {
  await context.route(
    (url) => (url.protocol === 'http:' || url.protocol === 'https:') && !LOCAL_HOSTS.has(url.hostname),
    (route) => route.abort('blockedbyclient'),
  );
};

// Blocked external requests (photos, fonts, APIs) log "Failed to load resource"; those are not app errors.
const IGNORED = [/Failed to load resource/i, /ERR_(NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|TUNNEL|PROXY|CONNECTION)/i, /net::/i];

export const test = base.extend<{ errors: string[]; showBackupReminder: boolean }>({
  // The daily backup reminder would cover every page in tests; it is switched off unless a test asks for it.
  showBackupReminder: [false, { option: true }],
  context: async ({ context }, use) => {
    await blockExternalRequests(context);
    await use(context);
  },
  page: async ({ page, showBackupReminder }, use) => {
    if (!showBackupReminder) {
      await page.addInitScript(() => {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        if (!localStorage.getItem('fitplan:backup')) localStorage.setItem('fitplan:backup', JSON.stringify({ lastPromptDay: today }));
      });
    }
    await use(page);
  },
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(`pageerror: ${error.message}`));
    page.on('console', (message) => {
      if (message.type() === 'error' && !IGNORED.some((re) => re.test(message.text()))) errors.push(`console: ${message.text()}`);
    });
    await use(errors);
  },
});

export { expect };

export const go = async (page: Page, route: string) => {
  await page.goto(`#${route}`);
  // A page title, or the "set up your profile" gate on pages that need a profile. Pages are separate chunks that the
  // dev server compiles on first request; under 4 parallel workers that can take longer than the default 5 s.
  await expect(page.locator('main h1').or(page.getByText('Set up your profile first')).first()).toBeVisible({ timeout: 15_000 });
};

/** Loads the built-in sample data through Data & Settings, like a user would. */
export const loadSampleData = async (page: Page) => {
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  const confirm = page.getByRole('dialog').getByRole('button', { name: /load|replace|continue/i });
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
};

const readOnce = (page: Page): Promise<any> =>
  page.evaluate(async () => {
    if (localStorage.getItem('fitplan:storage') !== 'indexeddb') return JSON.parse(localStorage.getItem('fitplan:data') ?? 'null');
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const req = indexedDB.open('fitplan', 1);
      req.onupgradeneeded = () => req.result.createObjectStore('kv');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    const text = await new Promise<unknown>((resolve, reject) => {
      const req = db.transaction('kv', 'readonly').objectStore('kv').get('data');
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return typeof text === 'string' ? JSON.parse(text) : null;
  });

/**
 * The saved AppData, wherever this browser keeps it (IndexedDB for new installs, localStorage before a move).
 * Saves are asynchronous, so it reads until two reads 100 ms apart agree.
 */
export const readStoredData = async (page: Page): Promise<any> => {
  let previous = JSON.stringify(await readOnce(page));
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await page.waitForTimeout(100);
    const next = JSON.stringify(await readOnce(page));
    if (next === previous) return JSON.parse(next);
    previous = next;
  }
  return JSON.parse(previous);
};

/** Waits until the app has written its latest state (saves are async with IndexedDB). */
export const waitForSave = async (page: Page, check: (data: any) => boolean) => {
  await expect.poll(async () => check(await readStoredData(page)), { timeout: 5000 }).toBe(true);
};
