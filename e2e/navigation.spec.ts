import type { Page } from '@playwright/test';
import { expect, go, loadSampleData, test } from './fixtures';

const isPhone = (page: Page) => (page.viewportSize()?.width ?? 1280) < 768;
const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

/** The Ranitidine card's "How to use, dose & interactions" link. */
const ranitidineLink = (page: Page) =>
  page
    .locator('main section')
    .filter({ has: page.getByRole('heading', { name: 'Ranitidine', exact: true }) })
    .getByRole('button', { name: /How to use, dose & interactions/ });

const openRanitidine = async (page: Page) => {
  await go(page, '/medicine');
  const link = ranitidineLink(page);
  await link.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400); // let the scroll position be recorded
  const before = await scrollY(page);
  expect(before).toBeGreaterThan(300);
  await link.click();
  await expect(page.getByRole('dialog').getByText('Ranitidine').first()).toBeVisible();
  await expect(page).toHaveURL(/med=ranitidine/);
  return before;
};

test.describe('module picker', () => {
  test('home lists the modules; a module shows only its own pages', async ({ page, errors }) => {
    await go(page, '/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Welcome to LifePlan');
    const modules = page.getByRole('navigation', { name: 'Modules' }).last();
    for (const name of ['Fitness', 'Food & Diet', 'Health', 'Parenting', 'Spiritual Guide', 'Finance']) {
      await expect(modules.getByRole('link', { name: new RegExp(`^${name}`) })).toBeVisible();
    }
    await modules.getByRole('link', { name: /^Health/ }).click();
    await expect(page).toHaveURL(/#\/cycle$/);
    // Only the Health pages are in the menu.
    const menu = isPhone(page) ? page.getByRole('navigation', { name: 'Health' }) : page.locator('aside nav');
    await expect(menu.getByRole('link', { name: /Cycle/ })).toBeVisible();
    await expect(menu.getByRole('link', { name: /Medicine/ })).toBeVisible();
    await expect(menu.getByRole('link', { name: /Workouts|Food Diary|Bible/ })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('phones have one menu: the header only goes back to the modules', async ({ page, errors }) => {
    test.skip(!isPhone(page), 'phone layout');
    await go(page, '/diary');
    const header = page.locator('header');
    await expect(header.getByRole('link', { name: 'All modules' })).toBeVisible();
    await expect(header.getByText('Food & Diet')).toBeVisible();
    await expect(header.getByRole('link', { name: /Fitness|Parenting/ })).toHaveCount(0);
    const bottom = page.getByRole('navigation', { name: 'Food & Diet' });
    await expect(bottom.getByRole('link')).toHaveCount(5);
    await header.getByRole('link', { name: 'All modules' }).click();
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.getByRole('navigation', { name: 'Food & Diet' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('continue where you left off, and a module reopens on its last page', async ({ page, errors }) => {
    await go(page, '/fasting');
    await go(page, '/');
    const resume = page.getByRole('link', { name: /Continue where you left off/ });
    await expect(resume).toContainText('Food & Diet · Fasting');
    await page.getByRole('navigation', { name: 'Modules' }).last().getByRole('link', { name: /^Food & Diet/ }).click();
    await expect(page).toHaveURL(/#\/fasting$/);
    expect(errors).toEqual([]);
  });

  test('greets by name with a profile; unknown routes go to the modules; the dashboard has its own address', async ({ page, errors }) => {
    await loadSampleData(page);
    await go(page, '/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Hi, Rina');
    await go(page, '/does-not-exist');
    await expect(page).toHaveURL(/#\/$/);
    await go(page, '/dashboard');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Rina');
    expect(errors).toEqual([]);
  });
});

test.describe('Back button', () => {
  test('Ranitidine: Back closes the dose details and returns to the same spot in the list', async ({ page, errors }) => {
    const before = await openRanitidine(page);
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/#\/medicine$/);
    expect(Math.abs((await scrollY(page)) - before)).toBeLessThanOrEqual(2);
    // Forward opens it again.
    await page.goForward();
    await expect(page.getByRole('dialog').getByText('Ranitidine').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('closing the details with × also keeps the spot, and Back then leaves the page', async ({ page, errors }) => {
    await go(page, '/');
    const before = await openRanitidine(page);
    await page.getByRole('dialog').getByRole('button', { name: /close/i }).first().click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/#\/medicine$/);
    expect(Math.abs((await scrollY(page)) - before)).toBeLessThanOrEqual(2);
    await page.goBack();
    await expect(page).toHaveURL(/#\/$/);
    expect(errors).toEqual([]);
  });

  test('a related medicine inside the details replaces it; Back closes the details', async ({ page, errors }) => {
    await openRanitidine(page);
    const related = page.getByRole('dialog').locator('section, div').filter({ has: page.getByText('Related', { exact: true }) }).last().getByRole('button');
    await expect(related.first()).toBeVisible();
    const name = (await related.first().textContent())!.trim();
    await related.first().click();
    await expect(page).not.toHaveURL(/med=ranitidine/);
    await expect(page).toHaveURL(/med=/);
    await expect(page.getByRole('dialog').getByRole('heading', { name }).first()).toBeVisible();
    await page.goBack();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('a shared link opens the details; closing stays on the page', async ({ page, errors }) => {
    await go(page, '/medicine?med=ranitidine');
    await expect(page.getByRole('dialog').getByText('Ranitidine').first()).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /close/i }).first().click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page).toHaveURL(/#\/medicine$/);
    await expect(page.locator('main h1')).toHaveText(/Medicine guide/);
    expect(errors).toEqual([]);
  });

  test('an unknown id in the URL opens nothing', async ({ page, errors }) => {
    await go(page, '/medicine?med=not-a-medicine');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('another page opens at the top; Back returns to the old scroll position', async ({ page, errors }) => {
    await go(page, '/medicine');
    await page.evaluate(() => window.scrollTo(0, 1800));
    await page.waitForTimeout(400);
    const before = await scrollY(page);
    expect(before).toBeGreaterThan(1000);
    // Leave through the app's own menu (a real history entry), then come back.
    await page.getByRole('link', { name: 'All modules' }).filter({ visible: true }).first().click();
    await expect(page).toHaveURL(/#\/$/);
    expect(await scrollY(page)).toBe(0);
    await page.getByRole('navigation', { name: 'Modules' }).last().getByRole('link', { name: /^Food & Diet/ }).click();
    expect(await scrollY(page)).toBe(0);
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL(/#\/medicine$/);
    await expect.poll(() => scrollY(page)).toBe(before);
    expect(errors).toEqual([]);
  });

  test('tabs: Back returns to the previous tab', async ({ page, errors }) => {
    await go(page, '/medicine');
    const main = page.locator('main');
    await main.getByRole('button', { name: 'By symptom' }).click();
    await main.getByRole('button', { name: 'Care guides' }).click();
    await expect(page).toHaveURL(/tab=guides/);
    await page.goBack();
    await expect(page).toHaveURL(/tab=symptoms/);
    await expect(page.getByRole('heading', { name: 'Demam', exact: true })).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/#\/medicine$/);
    expect(errors).toEqual([]);
  });

  test('a typed address opens at the top even after scrolling another typed address', async ({ page, errors }) => {
    await go(page, '/medicine');
    await page.evaluate(() => window.scrollTo(0, 1800));
    await page.waitForTimeout(400);
    await go(page, '/diet-guide');
    expect(await scrollY(page)).toBe(0);
    expect(errors).toEqual([]);
  });

  test('search and filters survive leaving the page and coming back', async ({ page, errors }) => {
    await go(page, '/');
    await go(page, '/medicine');
    await page.getByLabel('Search medicines and guides').fill('maag');
    await expect(page).toHaveURL(/q=maag/);
    await go(page, '/fasting');
    await page.goBack();
    await expect(page.getByLabel('Search medicines and guides')).toHaveValue('maag');
    // Typing replaces the entry: one Back leaves the page instead of undoing each letter.
    await page.getByLabel('Search medicines and guides').fill('maagx');
    await page.goBack();
    await expect(page).not.toHaveURL(/medicine/);
    expect(errors).toEqual([]);
  });

  const detailCases: [string, string, (page: Page) => Promise<void>, RegExp][] = [
    [
      'prayer',
      '/prayers',
      async (page) => page.locator('main').getByRole('button', { name: /Bapa Kami/ }).first().click(),
      /prayer=bapa-kami/,
    ],
    [
      'verse topic',
      '/bible?tab=topics',
      async (page) => page.locator('main').getByRole('button').filter({ hasText: /\d+ ayat/ }).first().click(),
      /topic=/,
    ],
    [
      'saint',
      '/readings?tab=saints',
      async (page) => page.locator('main').getByRole('button').filter({ hasText: /Santo|Santa|St\.|Sta\./ }).first().click(),
      /saint=/,
    ],
  ];
  for (const [label, route, open, url] of detailCases) {
    test(`${label} details close with Back`, async ({ page, errors }) => {
      await go(page, route);
      await open(page);
      await expect(page).toHaveURL(url);
      await expect(page.getByRole('dialog')).toBeVisible();
      await page.goBack();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      await expect(page).not.toHaveURL(url);
      expect(errors).toEqual([]);
    });
  }
});
