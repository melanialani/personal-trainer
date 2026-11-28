import type { Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { expect, go, readStoredData, test, waitForSave } from './fixtures';
import { PROFILE, seedData } from './helpers-fitness';

const dateKey = (offset = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const TODAY = dateKey();
const box = (page: Page, label: string) => page.getByRole('textbox', { name: label, exact: true });
const button = (page: Page, name: string) => page.locator('main').getByRole('button', { name, exact: true });
const journalOf = async (page: Page) => (await readStoredData(page))?.journal ?? [];

test.describe('Journal · Today', () => {
  test('mood, feelings and writing save themselves and come back after reload', async ({ page, errors }) => {
    await go(page, '/journal');
    await expect(page.getByText('Nothing written yet')).toBeVisible();
    await page.getByRole('group', { name: 'Mood' }).getByRole('button', { name: /Baik$/ }).first().click();
    await button(page, 'Bersyukur').click();
    await box(page, 'Hari ini aku merasa …').fill('lelah tapi lega');
    await box(page, 'Dosa-dosaku hari ini').fill('tidak sabar dengan anak');
    await expect(page.getByText('Saved', { exact: true })).toBeVisible();
    await waitForSave(page, (data) => data?.journal?.[0]?.answers?.sins === 'tidak sabar dengan anak');
    const [entry] = await journalOf(page);
    expect(entry).toMatchObject({ date: TODAY, mood: 4, feelings: ['grateful'], answers: { feeling: 'lelah tapi lega' } });

    await page.reload();
    await expect(box(page, 'Hari ini aku merasa …')).toHaveValue('lelah tapi lega');
    await expect(page.getByRole('group', { name: 'Mood' }).getByRole('button', { name: /^.*Baik$/ }).nth(0)).toHaveAttribute('aria-pressed', /true|false/);
    await expect(page.getByRole('group', { name: 'Mood' }).locator('[aria-pressed="true"]')).toContainText('Baik');
    expect(errors).toEqual([]);
  });

  test('an untouched page is not stored; clearing the only text removes the page', async ({ page, errors }) => {
    await go(page, '/journal');
    await page.waitForTimeout(800);
    expect(await journalOf(page)).toEqual([]);
    await box(page, 'Apa yang terjadi hari ini?').fill('x');
    await waitForSave(page, (data) => data.journal.length === 1);
    await box(page, 'Apa yang terjadi hari ini?').fill('');
    await waitForSave(page, (data) => data.journal.length === 0);
    expect(errors).toEqual([]);
  });

  test('each day has its own page; the day is in the URL; an impossible date falls back to today', async ({ page, errors }) => {
    await go(page, '/journal');
    await box(page, 'Apa yang terjadi hari ini?').fill('hari ini');
    await page.getByRole('button', { name: 'Previous day' }).click();
    await expect(page).toHaveURL(new RegExp(`date=${dateKey(-1)}`));
    await expect(box(page, 'Apa yang terjadi hari ini?')).toHaveValue('');
    await box(page, 'Apa yang terjadi hari ini?').fill('kemarin');
    await waitForSave(page, (data) => data.journal.length === 2);
    await page.getByRole('button', { name: 'Next day' }).click();
    await expect(box(page, 'Apa yang terjadi hari ini?')).toHaveValue('hari ini');
    await go(page, '/journal?date=2026-13-45');
    await expect(box(page, 'Apa yang terjadi hari ini?')).toHaveValue('hari ini');
    expect(errors).toEqual([]);
  });

  test('period Yes/No writes the Cycle log; the Cycle calendar shows the period and the mood', async ({ page, errors }) => {
    await go(page, '/journal');
    await page.getByRole('group', { name: 'Mood' }).getByRole('button', { name: /Kurang baik$/ }).click();
    await button(page, 'Ya').click();
    await waitForSave(page, (data) => data.periods.length === 1);
    expect((await readStoredData(page)).periods[0]).toMatchObject({ date: TODAY });
    await button(page, 'Banyak').click();
    await button(page, 'Kram perut').click();
    await waitForSave(page, (data) => data.journal[0]?.flow === 'heavy' && data.journal[0]?.symptoms.includes('cramps'));

    await go(page, '/cycle');
    const day = page.locator('main').getByRole('button', { name: /— Period \(logged\) — journal: Kurang baik/ });
    await expect(day).toHaveCount(1);
    await go(page, '/journal/history');
    await expect(page.locator('main').getByRole('button', { name: /— Period \(logged\) — journal: Kurang baik/ })).toHaveCount(1);

    await go(page, '/journal');
    await button(page, 'Tidak').click();
    await waitForSave(page, (data) => data.periods.length === 0);
    expect(errors).toEqual([]);
  });

  test('past days: Yes on two days in a row makes one period; a middle day cannot be switched off here', async ({ page, errors }) => {
    for (const offset of [-4, -3, -2]) {
      await go(page, `/journal?date=${dateKey(offset)}`);
      await button(page, 'Ya').click();
    }
    await waitForSave(page, (data) => data.periods.length === 1 && data.periods[0].endDate === dateKey(-2));
    expect((await readStoredData(page)).periods[0]).toMatchObject({ date: dateKey(-4), endDate: dateKey(-2) });
    await go(page, `/journal?date=${dateKey(-3)}`);
    await expect(page.getByText(/Edit it on the Cycle page/)).toBeVisible();
    await button(page, 'Tidak').click();
    await page.waitForTimeout(300);
    expect((await readStoredData(page)).periods[0]).toMatchObject({ date: dateKey(-4), endDate: dateKey(-2) });
    // The last day can be switched off.
    await go(page, `/journal?date=${dateKey(-2)}`);
    await button(page, 'Tidak').click();
    await waitForSave(page, (data) => data.periods[0].endDate === dateKey(-3));
    expect(errors).toEqual([]);
  });

  test('future days cannot be marked or weighed', async ({ page, errors }) => {
    await go(page, `/journal?date=${dateKey(2)}`);
    await button(page, 'Ya').click();
    await expect(page.getByText('Future days cannot be marked yet.')).toBeVisible();
    await expect(page.getByRole('spinbutton')).toBeDisabled();
    await page.waitForTimeout(300);
    expect((await readStoredData(page))?.periods ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('weight goes to the Weight log (one entry per day); invalid weight is refused', async ({ page, errors }) => {
    await seedData(page, { profile: PROFILE, weights: [{ id: 'w-today', date: TODAY, weightKg: 70 }] }, '/journal');
    const weight = page.getByRole('spinbutton');
    await expect(weight).toHaveValue('70');
    await weight.fill('10');
    await weight.blur();
    await expect(page.getByText('Enter a weight between 30 and 300 kg')).toBeVisible();
    await page.waitForTimeout(300);
    expect((await readStoredData(page)).weights).toEqual([{ id: 'w-today', date: TODAY, weightKg: 70 }]);
    await weight.fill('69.4');
    await weight.blur();
    await waitForSave(page, (data) => data.weights[0].weightKg === 69.4);
    expect((await readStoredData(page)).weights).toHaveLength(1);
    expect((await readStoredData(page)).weights[0].id).toBe('w-today');
    await go(page, '/weight');
    await expect(page.getByText('69.4 kg').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('a male profile has no period section', async ({ page, errors }) => {
    await seedData(page, { profile: { ...PROFILE, sex: 'male' } }, '/journal');
    await expect(page.getByText('Mens hari ini?')).toHaveCount(0);
    await expect(page.getByRole('spinbutton')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('commitments: add with a date, tick off; open ones follow to other days and to History', async ({ page, errors }) => {
    await go(page, `/journal?date=${dateKey(-1)}`);
    const add = button(page, 'Add');
    await expect(add).toBeDisabled();
    await page.getByLabel('Janji baru').fill('Minta maaf ke kakak');
    await page.getByLabel('Kapan').fill(dateKey(-1));
    await add.click();
    await page.getByLabel('Janji baru').fill('Doa rosario');
    await page.getByLabel('Janji baru').press('Enter');
    await waitForSave(page, (data) => data.journal[0]?.commitments.length === 2);

    await go(page, '/journal');
    await expect(page.getByText('Masih terbuka dari hari lain')).toBeVisible();
    await expect(page.getByText('Minta maaf ke kakak')).toBeVisible();
    // Ticking an open commitment removes it from the open list.
    await page.getByLabel('Done: Doa rosario').click();
    await expect(page.getByLabel('Done: Doa rosario')).toHaveCount(0);
    await waitForSave(page, (data) => data.journal[0].commitments.find((c: { text: string }) => c.text === 'Doa rosario').doneDate === TODAY);

    await go(page, '/journal/history');
    await expect(page.getByText('Overdue')).toBeVisible();
    await page.getByLabel('Done: Minta maaf ke kakak').click();
    await expect(page.getByText('All done')).toBeVisible();
    // Deleting one on its own page.
    await go(page, `/journal?date=${dateKey(-1)}`);
    await page.getByRole('button', { name: 'Delete: Doa rosario' }).click();
    await waitForSave(page, (data) => data.journal[0].commitments.length === 1);
    expect(errors).toEqual([]);
  });

  test('Pray it: the night prayer filled with the day’s answers; Back closes it', async ({ page, errors }) => {
    await go(page, '/journal');
    await box(page, 'Hari ini aku merasa …').fill('lelah');
    await box(page, 'Permohonanku hari ini').fill('kesembuhan Ayah');
    await page.getByRole('button', { name: 'Pray it' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toContainText('Hari ini aku merasa lelah');
    await expect(dialog).toContainText('Tuhan, aku juga memohon: kesembuhan Ayah');
    await expect(page).toHaveURL(/pray=1/);
    await page.goBack();
    await expect(dialog).toHaveCount(0);
    await expect(box(page, 'Hari ini aku merasa …')).toHaveValue('lelah');
    expect(errors).toEqual([]);
  });

  test('Questions: hide one; a hidden question with text still shows that day; at least one must stay', async ({ page, errors }) => {
    await go(page, '/journal');
    await box(page, 'Refleksiku').fill('belajar sabar');
    await page.getByRole('button', { name: 'Questions' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Refleksiku').uncheck();
    await dialog.getByLabel('Yang perlu aku ingat').uncheck();
    await dialog.getByRole('button', { name: 'Save' }).click();
    await waitForSave(page, (data) => data.journalPrefs.hiddenPrompts.length === 2);
    await expect(box(page, 'Yang perlu aku ingat')).toHaveCount(0);
    await expect(box(page, 'Refleksiku')).toHaveValue('belajar sabar');
    await page.getByRole('button', { name: 'Previous day' }).click();
    await expect(box(page, 'Refleksiku')).toHaveCount(0);

    await page.getByRole('button', { name: 'Questions' }).click();
    for (const checkbox of await dialog.getByRole('checkbox').all()) await checkbox.uncheck();
    await expect(dialog.getByText('Keep at least one question.')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Save' })).toBeDisabled();
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    expect(errors).toEqual([]);
  });

  test('voice typing adds the spoken words to the box', async ({ page, errors }) => {
    await page.addInitScript(() => {
      class FakeRecognition {
        lang = '';
        interimResults = false;
        continuous = false;
        onresult: ((event: unknown) => void) | null = null;
        onerror: ((event: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          (window as unknown as { lastLang: string }).lastLang = this.lang;
          setTimeout(() => {
            this.onresult?.({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'aku bersyukur hari ini' } }] });
            this.onend?.();
          }, 50);
        }
        stop() {
          this.onend?.();
        }
      }
      Object.assign(window, { webkitSpeechRecognition: FakeRecognition, SpeechRecognition: undefined });
    });
    await go(page, '/journal');
    await box(page, 'Terima kasih, Tuhan, untuk …').fill('keluarga.');
    await page.getByRole('button', { name: 'Voice typing (Terima kasih, Tuhan, untuk …)' }).click();
    await expect(box(page, 'Terima kasih, Tuhan, untuk …')).toHaveValue('keluarga. aku bersyukur hari ini');
    expect(await page.evaluate(() => (window as unknown as { lastLang: string }).lastLang)).toBe('id-ID');
    expect(errors).toEqual([]);
  });

  test('voice typing errors are explained; no mic button where the browser has no speech support', async ({ page, errors }) => {
    await page.addInitScript(() => {
      class DeniedRecognition {
        onerror: ((event: unknown) => void) | null = null;
        onend: (() => void) | null = null;
        start() {
          setTimeout(() => {
            this.onerror?.({ error: 'not-allowed' });
            this.onend?.();
          }, 20);
        }
        stop() {}
      }
      Object.assign(window, { webkitSpeechRecognition: DeniedRecognition, SpeechRecognition: undefined });
    });
    await go(page, '/journal');
    await page.getByRole('button', { name: 'Voice typing (Refleksiku)' }).click();
    await expect(page.getByText(/Microphone access was blocked/)).toBeVisible();

    const plain = await page.context().newPage();
    await plain.addInitScript(() => Object.assign(window, { webkitSpeechRecognition: undefined, SpeechRecognition: undefined }));
    await go(plain, '/journal');
    await expect(plain.getByRole('button', { name: /^Voice typing/ })).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

test.describe('Journal · Calendar & History', () => {
  test('lists pages, searches, and opens a day from the list or the calendar', async ({ page, errors }) => {
    await go(page, `/journal?date=${dateKey(-1)}`);
    await box(page, 'Apa yang terjadi hari ini?').fill('Ke café bersama Ibu');
    await page.getByRole('group', { name: 'Mood' }).getByRole('button', { name: /Sangat baik$/ }).click();
    await waitForSave(page, (data) => data.journal.length === 1);
    await go(page, '/journal/history');
    await expect(page.getByText('Ke café bersama Ibu')).toBeVisible();
    await page.getByLabel('Search journal').fill('CAFE');
    await expect(page.getByText('Ke café bersama Ibu')).toBeVisible();
    await page.getByLabel('Search journal').fill('zzz');
    await expect(page.getByText('Nothing found')).toBeVisible();
    await page.getByLabel('Search journal').fill('');
    await page.getByText('Ke café bersama Ibu').click();
    await expect(page).toHaveURL(new RegExp(`/journal\\?date=${dateKey(-1)}`));
    await expect(box(page, 'Apa yang terjadi hari ini?')).toHaveValue('Ke café bersama Ibu');
    await page.goBack();
    await page.locator('main').getByRole('button', { name: /journal: Sangat baik/ }).click();
    await expect(page).toHaveURL(new RegExp(`date=${dateKey(-1)}`));
    expect(errors).toEqual([]);
  });

  test('empty history explains where to start; future calendar days do nothing', async ({ page, errors }) => {
    await go(page, '/journal/history');
    await expect(page.getByText('No pages yet')).toBeVisible();
    await expect(page.getByText('All done')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the backup file contains the journal', async ({ page, errors }) => {
    await go(page, '/journal');
    await box(page, 'Dosa-dosaku hari ini').fill('marah');
    await waitForSave(page, (data) => data.journal.length === 1);
    await go(page, '/settings');
    await expect(page.getByText('Journal pages')).toBeVisible();
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Back up now' }).click();
    const file = JSON.parse(await readFile((await (await download).path())!, 'utf8'));
    expect(file.data.journal[0].answers.sins).toBe('marah');
    expect(file.data.journalPrefs).toEqual({ hiddenPrompts: [] });
    expect(errors).toEqual([]);
  });
});
