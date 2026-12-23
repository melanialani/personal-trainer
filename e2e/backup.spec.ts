import { readFile } from 'node:fs/promises';
import type { Browser, Page } from '@playwright/test';
import { blockExternalRequests, expect, go, loadSampleData, readStoredData, test, waitForSave } from './fixtures';

// Each test walks through several full page loads; allow more than the default 30 s when the machine is busy.
test.describe.configure({ timeout: 60_000 });

const fileInput = (page: Page) => page.getByTestId('restore-file-input');

const backUp = async (page: Page) => {
  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Back up now' }).first().click();
  const download = await downloadPromise;
  return { name: download.suggestedFilename(), text: await readFile((await download.path())!, 'utf8') };
};

const restore = async (page: Page, text: string, name = 'backup.json') =>
  fileInput(page).setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(text) });

/** A fresh browser context whose localStorage already holds `data` the old way (before IndexedDB). */
const legacyPage = async (browser: Browser, data: unknown): Promise<Page> => {
  const context = await browser.newContext();
  await blockExternalRequests(context);
  const page = await context.newPage();
  await page.addInitScript((text) => {
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    localStorage.setItem('fitplan:data', text);
    localStorage.setItem('fitplan:backup', JSON.stringify({ lastPromptDay: new Date().toISOString().slice(0, 10) }));
  }, JSON.stringify(data));
  return page;
};

const sampleWithPeriod = async (page: Page) => {
  await loadSampleData(page);
  await waitForSave(page, (data) => data?.profile?.name === 'Rina');
  return readStoredData(page);
};

test.describe('backup', () => {
  test('Back up now downloads every record exactly as stored', async ({ page, errors }) => {
    const stored = await sampleWithPeriod(page);
    const { name, text } = await backUp(page);
    expect(name).toMatch(/^lifeplan-backup-\d{4}-\d{2}-\d{2}\.json$/);
    const file = JSON.parse(text);
    expect(file).toMatchObject({ app: 'fitplan', schemaVersion: 2 });
    expect(file.appVersion).toMatch(/^\d+\.\d+\.\d+$/);
    expect(file.data).toEqual(stored);
    await expect(page.getByText('Last backup on this device')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('full cycle: back up, delete everything, restore → identical data', async ({ page, errors }) => {
    const stored = await sampleWithPeriod(page);
    const { text } = await backUp(page);

    await page.getByRole('button', { name: 'Delete all data' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
    await waitForSave(page, (data) => data.profile === null && data.weights.length === 0);

    await restore(page, text);
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('This browser has no data yet')).toBeVisible();
    await dialog.getByRole('button', { name: 'Replace my data' }).click();
    await expect(page.getByText('Backup restored')).toBeVisible();
    await waitForSave(page, (data) => data.profile?.name === 'Rina');
    expect(await readStoredData(page)).toEqual(stored);

    await page.reload();
    await go(page, '/');
    await expect(page.getByText(/Rina/).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('restore over existing data downloads a safety copy first, and Undo brings the old data back', async ({ page, errors }) => {
    const original = await sampleWithPeriod(page);
    const other = { ...original, ownerId: original.ownerId, weights: original.weights.slice(0, 2), periods: [] };
    const file = JSON.stringify({ app: 'fitplan', schemaVersion: 2, exportedAt: new Date().toISOString(), data: other });

    await restore(page, file);
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Everything currently in this browser will be replaced')).toBeVisible();
    await expect(dialog.getByText('may belong to someone else')).toHaveCount(0);
    const safety = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Replace my data' }).click();
    const download = await safety;
    expect(download.suggestedFilename()).toMatch(/^lifeplan-before-restore-/);
    expect(JSON.parse(await readFile((await download.path())!, 'utf8')).data).toEqual(original);
    await waitForSave(page, (data) => data.weights.length === 2);

    await page.getByRole('button', { name: 'Undo' }).click();
    await expect(page.getByText('Restore undone')).toBeVisible();
    await waitForSave(page, (data) => data.weights.length === original.weights.length);
    expect(await readStoredData(page)).toEqual(original);
    expect(errors).toEqual([]);
  });

  test('restore without the safety copy does not download anything', async ({ page, errors }) => {
    const original = await sampleWithPeriod(page);
    await restore(page, JSON.stringify({ app: 'fitplan', data: { ...original, weights: [] } }));
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel(/Download a copy of the current data first/).uncheck();
    let downloaded = false;
    page.on('download', () => (downloaded = true));
    await dialog.getByRole('button', { name: 'Replace my data' }).click();
    await waitForSave(page, (data) => data.weights.length === 0);
    expect(downloaded).toBe(false);
    expect(errors).toEqual([]);
  });

  test("restoring someone else's backup warns, and Cancel keeps the current data", async ({ page, errors }) => {
    const original = await sampleWithPeriod(page);
    const budi = { ...original, ownerId: 'someone-else', profile: { ...original.profile, name: 'Budi' } };
    await restore(page, JSON.stringify({ app: 'fitplan', data: budi }));
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('This backup may belong to someone else.')).toBeVisible();
    await expect(dialog.getByText(/belongs to "Budi".*"Rina"/)).toBeVisible();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await expect(dialog).toHaveCount(0);
    expect(await readStoredData(page)).toEqual(original);
    expect(errors).toEqual([]);
  });

  test("restoring someone else's backup after the warning replaces everything (no mixing)", async ({ page, errors }) => {
    const original = await sampleWithPeriod(page);
    const budi = { ...original, ownerId: 'someone-else', profile: { ...original.profile, name: 'Budi' }, weights: [{ id: 'w-b', date: '2026-11-01', weightKg: 80 }], periods: [] };
    await restore(page, JSON.stringify({ app: 'fitplan', data: budi }));
    await page.getByRole('dialog').getByLabel(/Download a copy/).uncheck();
    await page.getByRole('dialog').getByRole('button', { name: 'Replace my data' }).click();
    await waitForSave(page, (data) => data.profile?.name === 'Budi');
    const stored = await readStoredData(page);
    expect(stored.weights).toEqual(budi.weights);
    expect(stored.ownerId).toBe('someone-else');
    expect(stored.foodLog).toEqual(original.foodLog);
    expect(errors).toEqual([]);
  });

  const badFiles: [string, string, RegExp][] = [
    ['an empty file', '', /empty/],
    ['a text file', 'hello world', /not a valid backup/],
    ['a truncated backup', '{"app":"fitplan","data":{"weights":[', /not a valid backup/],
    ['another app’s JSON', '{"app":"other","data":{}}', /not a LifePlan backup/],
    ['a backup from a newer version', '{"app":"fitplan","data":{"version":99}}', /newer version/],
  ];
  for (const [label, text, message] of badFiles) {
    test(`rejects ${label} and leaves the data untouched`, async ({ page, errors }) => {
      const original = await sampleWithPeriod(page);
      await restore(page, text);
      await expect(page.getByText(message)).toBeVisible();
      await expect(page.getByRole('dialog')).toHaveCount(0);
      expect(await readStoredData(page)).toEqual(original);
      expect(errors).toEqual([]);
    });
  }

  test('restores a schema 1 backup (with the old water log)', async ({ page, errors }) => {
    const original = await sampleWithPeriod(page);
    const { ownerId: _owner, ...rest } = original;
    const v1 = { ...rest, version: 1, water: { '2026-11-01': 1500 }, profile: { ...original.profile, waterTargetMl: 2000 } };
    await page.getByRole('button', { name: 'Delete all data' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
    await restore(page, JSON.stringify({ app: 'fitplan', exportedAt: '2026-01-01T00:00:00Z', data: v1 }));
    await page.getByRole('dialog').getByRole('button', { name: 'Replace my data' }).click();
    await waitForSave(page, (data) => data.profile?.name === 'Rina');
    const stored = await readStoredData(page);
    expect(stored.water).toBeUndefined();
    expect(stored.profile.waterTargetMl).toBeUndefined();
    expect(stored.weights).toEqual(original.weights);
    expect(stored.ownerId).not.toBe('');
    expect(errors).toEqual([]);
  });
});

test.describe('backup reminder', () => {
  test.use({ showBackupReminder: true });

  test('does not show on a fresh install without data', async ({ page, errors }) => {
    await go(page, '/');
    await page.waitForTimeout(500);
    await expect(page.getByText('Back up your data')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('shows once a day when there are changes, with the data size; Later hides it until tomorrow', async ({ page, errors }) => {
    await loadSampleData(page);
    await page.reload();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Back up your data')).toBeVisible();
    await expect(dialog.getByTestId('storage-usage')).toContainText(/Data size \d/);
    await dialog.getByRole('button', { name: 'Later' }).click();
    await expect(dialog).toHaveCount(0);
    await page.reload();
    await go(page, '/weight');
    await page.waitForTimeout(500);
    await expect(page.getByText('Back up your data')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Back up now in the reminder downloads the full backup and stops the reminder', async ({ page, errors }) => {
    await loadSampleData(page);
    const stored = await readStoredData(page);
    await page.reload();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Back up your data')).toBeVisible();
    const downloadPromise = page.waitForEvent('download');
    await dialog.getByRole('button', { name: 'Back up now' }).click();
    const file = JSON.parse(await readFile((await (await downloadPromise).path())!, 'utf8'));
    expect(file.data).toEqual(stored);
    await expect(dialog).toHaveCount(0);
    // Next day, nothing changed → no reminder.
    await page.evaluate(() => {
      const state = JSON.parse(localStorage.getItem('fitplan:backup')!);
      localStorage.setItem('fitplan:backup', JSON.stringify({ ...state, lastPromptDay: '2000-01-01' }));
    });
    await page.reload();
    await go(page, '/');
    await page.waitForTimeout(500);
    await expect(page.getByText('Back up your data')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('moving to the larger storage', () => {
  test('moves old localStorage data to IndexedDB, keeps a spare copy, and the spare can be deleted', async ({ page, browser, errors }) => {
    const sample = await sampleWithPeriod(page);
    const legacy = await legacyPage(browser, { ...sample, ownerId: 'legacy-owner' });
    const legacyErrors: string[] = [];
    legacy.on('pageerror', (error) => legacyErrors.push(error.message));

    await go(legacy, '/settings');
    await expect(legacy.getByText('Old storage (localStorage)')).toBeVisible();
    await legacy.getByRole('button', { name: 'Move data to the larger storage' }).click();
    await expect(legacy.getByText('Data moved to the larger storage')).toBeVisible();
    await expect(legacy.getByText('Large storage (IndexedDB)')).toBeVisible();
    expect(await legacy.evaluate(() => localStorage.getItem('fitplan:storage'))).toBe('indexeddb');
    expect(await readStoredData(legacy)).toEqual({ ...sample, ownerId: 'legacy-owner' });

    await legacy.reload();
    await go(legacy, '/settings');
    await expect(legacy.getByText('A spare copy from before the move')).toBeVisible();
    await legacy.getByRole('button', { name: 'Delete old copy' }).click();
    await legacy.getByRole('dialog').getByRole('button', { name: 'Delete old copy' }).click();
    await expect(legacy.getByText('Old copy deleted')).toBeVisible();
    expect(await legacy.evaluate(() => localStorage.getItem('fitplan:data'))).toBeNull();

    await legacy.reload();
    await go(legacy, '/');
    await expect(legacy.getByText(/Rina/).first()).toBeVisible();
    expect(await readStoredData(legacy)).toEqual({ ...sample, ownerId: 'legacy-owner' });
    expect(legacyErrors).toEqual([]);
    expect(errors).toEqual([]);
    await legacy.context().close();
  });

  test('old schema 1 data in localStorage still opens (water dropped) and gets an owner id', async ({ page, browser, errors }) => {
    const sample = await sampleWithPeriod(page);
    const { ownerId: _o, ...rest } = sample;
    const legacy = await legacyPage(browser, { ...rest, version: 1, water: { '2026-11-01': 1500 } });
    await go(legacy, '/');
    await expect(legacy.getByText(/Rina/).first()).toBeVisible();
    await waitForSave(legacy, (data) => typeof data.ownerId === 'string' && data.ownerId.length > 0 && data.water === undefined);
    expect(errors).toEqual([]);
    await legacy.context().close();
  });
});

test('two open tabs stay in sync', async ({ page, context, errors }) => {
  await sampleWithPeriod(page);
  const second = await context.newPage();
  await go(second, '/settings');
  await expect(second.getByText('Rina').first()).toBeVisible();
  await page.getByRole('button', { name: 'Delete all data' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete everything' }).click();
  await expect(second.getByRole('definition').filter({ hasText: 'Not set' })).toBeVisible();
  expect(errors).toEqual([]);
});
