import { expect, test, type Page } from '@playwright/test';

const errorsOf = (page: Page) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
};

/** Waits until the service worker controls the page and has finished precaching. */
const waitForOffline = async (page: Page) => {
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  if (!(await page.evaluate(() => Boolean(navigator.serviceWorker.controller)))) await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
};

test.beforeEach(async ({ page }) => {
  // Keep the daily backup reminder from covering the page.
  await page.addInitScript(() => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    localStorage.setItem('fitplan:backup', JSON.stringify({ lastPromptDay: today }));
  });
});

test('installable: manifest with icons, theme and standalone display', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBe('/personal-trainer/manifest.webmanifest');
  const manifest = await (await request.get(href!)).json();
  expect(manifest).toMatchObject({ short_name: 'LifePlan', start_url: '/personal-trainer/', scope: '/personal-trainer/', display: 'standalone' });
  for (const icon of manifest.icons as { src: string }[]) expect((await request.get(`/personal-trainer/${icon.src}`)).status()).toBe(200);
  expect(manifest.icons.some((icon: { sizes: string; purpose?: string }) => icon.sizes === '512x512' && icon.purpose === 'maskable')).toBe(true);
});

test('after one visit the app opens and navigates offline, pages loaded on demand included', async ({ page, context }) => {
  const errors = errorsOf(page);
  await page.goto('./');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to LifePlan');
  await waitForOffline(page);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to LifePlan');

  // Pages never opened online are precached chunks.
  await page.goto('./#/finance');
  await expect(page.getByRole('heading', { name: 'Savings Simulator', level: 1 })).toBeVisible();
  await page.getByLabel('Monthly income', { exact: true }).fill('12000000');
  await expect(page.getByLabel('Monthly income', { exact: true })).toHaveValue('12.000.000');

  // The world gold price cannot load offline: a friendly message, manual entry still works.
  await page.goto('./#/finance/gold');
  await expect(page.getByText('Could not load the world price')).toBeVisible();
  await page.goto('./#/medicine');
  await expect(page.getByRole('heading', { name: 'Medicine guide', level: 1 })).toBeVisible();
  expect(errors).toEqual([]);
});

test('a Bible chapter read online is there offline', async ({ page, context }) => {
  const errors = errorsOf(page);
  await page.goto('./#/bible?ref=JOH.3.16');
  await waitForOffline(page);
  await page.goto('./#/bible?ref=JOH.3.16');
  await expect(page.locator('[data-verse="16"]')).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('[data-verse="16"]')).toBeVisible();
  expect(errors).toEqual([]);
});
