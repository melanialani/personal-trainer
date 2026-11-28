import { test as base, expect, type Page } from '@playwright/test';

/** Every route the app serves (keep in sync with src/App.tsx). */
export const ROUTES = [
  '/',
  '/diary',
  '/lookup',
  '/meal-plan',
  '/workouts',
  '/weight',
  '/medicine',
  '/fasting',
  '/cycle',
  '/diet-guide',
  '/children',
  '/development',
  '/immunization',
  '/growth',
  '/bible',
  '/readings',
  '/prayers',
  '/rosary',
  '/bmi',
  '/profile',
  '/settings',
];

// Hot-linked exercise photos / fonts may be blocked in the test sandbox; those are not app errors.
const IGNORED = [/Failed to load resource/i, /ERR_(NAME_NOT_RESOLVED|INTERNET_DISCONNECTED|TUNNEL|PROXY|CONNECTION)/i, /net::/i];

export const test = base.extend<{ errors: string[] }>({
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
  // A page title, or the "set up your profile" gate on pages that need a profile.
  await expect(page.locator('main h1').or(page.getByText('Set up your profile first')).first()).toBeVisible();
};

/** Loads the built-in sample data through Data & Settings, like a user would. */
export const loadSampleData = async (page: Page) => {
  await go(page, '/settings');
  await page.getByRole('button', { name: 'Load sample data' }).click();
  const confirm = page.getByRole('dialog').getByRole('button', { name: /load|replace|continue/i });
  if (await confirm.isVisible().catch(() => false)) await confirm.click();
};
