import { expect, go, test } from './fixtures';
import {
  card,
  confirmDialog,
  daysFromToday,
  dialog,
  expectChipActive,
  expectTabActive,
  formatInBrowser,
  monthsAgo,
  seed,
  seedChildren,
  stored,
  storedChildren,
  storedNotes,
  toast,
  today,
} from './helpers-parenting';

// ---------------------------------------------------------------------------------------------
// Parenting
// ---------------------------------------------------------------------------------------------

const ANA = { id: 'child-ana', name: 'Ana', sex: 'female' as const, birthDate: monthsAgo(6) };
const BUDI = { id: 'child-budi', name: 'Budi', sex: 'male' as const, birthDate: monthsAgo(36) };

test.describe('Parenting · My Children', () => {
  test('add child: validation blocks empty name, future and too-old birth dates; a valid child is saved', async ({ page, errors }) => {
    await go(page, '/children');
    await expect(page.getByText('Add your first child')).toBeVisible();

    await page.getByRole('button', { name: 'Add child' }).click();
    const form = dialog(page, 'Add child');
    await expect(form.getByRole('heading', { name: 'Add child' })).toBeVisible();
    const save = form.getByRole('button', { name: 'Save' });
    const name = form.getByLabel('Name or nickname');
    const birth = form.getByLabel('Birth date');

    // Nothing filled.
    await expect(save).toBeDisabled();
    // Name only.
    await name.fill('Kenzo');
    await expect(save).toBeDisabled();
    // Future birth date: inline error, still disabled.
    await birth.fill(daysFromToday(1));
    await expect(form.getByText('Birth date cannot be in the future.')).toBeVisible();
    await expect(save).toBeDisabled();
    // Older than 19 years: disabled.
    await birth.fill(monthsAgo(12 * 20));
    await expect(form.getByText('Birth date cannot be in the future.')).toBeHidden();
    await expect(save).toBeDisabled();
    // Valid date but a blank (whitespace) name.
    await birth.fill(ANA.birthDate);
    await name.fill('   ');
    await expect(save).toBeDisabled();

    await name.fill('  Kenzo  ');
    await form.getByRole('button', { name: 'Boy', exact: true }).click();
    await expect(save).toBeEnabled();
    await save.click();

    await expect(toast(page, 'Child added')).toBeVisible();
    await expect(form).toBeHidden();
    await expect(page.getByRole('button', { name: 'Kenzo · 6 bulan' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Kenzo · 6 bulan' })).toBeVisible();
    await expect(page.getByText('Add your first child')).toBeHidden();

    const data = await stored(page);
    expect(data.parenting.children).toHaveLength(1);
    const saved = data.parenting.children[0];
    expect(saved).toMatchObject({ name: 'Kenzo', sex: 'male', birthDate: ANA.birthDate, measurements: [], vaccines: {}, supplements: [], milestones: {} });
    expect(data.parenting.activeChildId).toBe(saved.id);
    expect(errors).toEqual([]);
  });

  test('add child: Cancel and × close without saving', async ({ page, errors }) => {
    await go(page, '/children');
    await page.getByRole('button', { name: 'Add child' }).click();
    let form = dialog(page, 'Add child');
    await form.getByLabel('Name or nickname').fill('Ghost');
    await form.getByLabel('Birth date').fill(ANA.birthDate);
    await form.getByRole('button', { name: 'Cancel' }).click();
    await expect(form).toBeHidden();

    // Reopening starts from an empty form.
    await page.getByRole('button', { name: 'Add child' }).click();
    form = dialog(page, 'Add child');
    await expect(form.getByLabel('Name or nickname')).toHaveValue('');
    await form.getByLabel('Name or nickname').fill('Ghost');
    await form.getByRole('button', { name: 'Close' }).click();
    await expect(form).toBeHidden();

    await expect(page.getByText('Add your first child')).toBeVisible();
    await expect(page.getByRole('button', { name: /Ghost/ })).toHaveCount(0);
    expect(await storedChildren(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('edit child: change name and sex; an emptied name cannot be saved', async ({ page, errors }) => {
    await seedChildren(page, [ANA]);
    await go(page, '/children');
    await page.getByRole('button', { name: 'Edit Ana' }).click();
    const form = dialog(page, 'Edit child');
    await expect(form.getByLabel('Name or nickname')).toHaveValue('Ana');
    await expect(form.getByLabel('Birth date')).toHaveValue(ANA.birthDate);

    await form.getByLabel('Name or nickname').fill('');
    await expect(form.getByRole('button', { name: 'Save' })).toBeDisabled();

    await form.getByLabel('Name or nickname').fill('Ana Maria');
    await form.getByRole('button', { name: 'Boy', exact: true }).click();
    await form.getByRole('button', { name: 'Save' }).click();

    await expect(toast(page, 'Child updated')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Ana Maria · 6 bulan' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit Ana Maria' })).toBeVisible();

    const data = await stored(page);
    expect(data.parenting.children).toHaveLength(1);
    expect(data.parenting.children[0]).toMatchObject({ id: ANA.id, name: 'Ana Maria', sex: 'male', birthDate: ANA.birthDate });
    expect(errors).toEqual([]);
  });

  test('delete child: Cancel keeps it, Delete removes the child and its records', async ({ page, errors }) => {
    await seedChildren(page, [{ ...ANA, vaccines: { 'hepb-0': ANA.birthDate } }]);
    await go(page, '/children');
    await page.getByRole('button', { name: 'Edit Ana' }).click();
    const form = dialog(page, 'Edit child');

    await form.getByRole('button', { name: 'Delete' }).click();
    await expect(confirmDialog(page)).toContainText('Ana and all of their records');
    await confirmDialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(confirmDialog(page)).toBeHidden();
    await expect(form).toBeVisible();
    await form.getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByRole('button', { name: 'Ana · 6 bulan' })).toBeVisible();
    // Nothing was written by the cancelled delete.
    expect(await stored(page)).toMatchObject({ parenting: { children: [{ id: ANA.id }] } });

    await page.getByRole('button', { name: 'Edit Ana' }).click();
    await form.getByRole('button', { name: 'Delete' }).click();
    await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();

    await expect(toast(page, 'Child removed')).toBeVisible();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByText('Add your first child')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit Ana' })).toHaveCount(0);

    const data = await stored(page);
    expect(data.parenting.children).toEqual([]);
    expect(data.parenting.activeChildId).toBe('');
    expect(errors).toEqual([]);
  });

  test('switch child updates the overview and is remembered', async ({ page, errors }) => {
    await seedChildren(page, [ANA, BUDI], ANA.id);
    await go(page, '/children');
    const anaChip = page.getByRole('button', { name: 'Ana · 6 bulan' });
    const budiChip = page.getByRole('button', { name: 'Budi · 3 tahun' });
    await expectChipActive(anaChip);
    await expectChipActive(budiChip, false);
    await expect(page.getByRole('heading', { name: 'Ana · 6 bulan' })).toBeVisible();

    await budiChip.click();
    await expectChipActive(budiChip);
    await expectChipActive(anaChip, false);
    await expect(page.getByRole('heading', { name: 'Budi · 3 tahun' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Edit Budi' })).toBeVisible();
    expect((await stored(page)).parenting.activeChildId).toBe(BUDI.id);

    // Clicking the active chip again changes nothing.
    await budiChip.click();
    await expect(page.getByRole('heading', { name: 'Budi · 3 tahun' })).toBeVisible();

    // The choice survives a reload and applies to the other parenting pages.
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Budi · 3 tahun' })).toBeVisible();
    await go(page, '/growth');
    await expect(page.getByRole('button', { name: "Budi's growth" })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('Parenting · Development', () => {
  test('without a child: stage picker and guide tab, milestones are read-only', async ({ page, errors }) => {
    await go(page, '/development');
    const newborn = page.getByRole('button', { name: 'Bayi baru lahir (0–2 bulan)' });
    await expectChipActive(newborn);
    await expect(page.getByText('The first milestone check is at 2 bulan.', { exact: false })).toBeVisible();
    await expect(page.getByText(/current stage/)).toHaveCount(0);

    const twoMonths = page.getByRole('button', { name: '2–4 bulan' });
    await twoMonths.click();
    await expectChipActive(twoMonths);
    await expectChipActive(newborn, false);
    await expect(page.getByRole('heading', { name: 'By 2 bulan, most children can…' })).toBeVisible();
    await expect(page.getByText('Melihat wajah Anda')).toBeVisible();
    // No child → nothing to tick.
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.getByText('You can tick these', { exact: false })).toHaveCount(0);
    await expect(card(page, 'When to see a doctor')).toBeVisible();

    // A non-checklist stage (6–8 years).
    await page.getByRole('button', { name: '6–8 tahun' }).click();
    await expect(page.getByRole('heading', { name: 'At 6–8 tahun, children often…' })).toBeVisible();

    await page.getByRole('button', { name: 'Parenting guide' }).click();
    await expectTabActive(page.getByRole('button', { name: 'Parenting guide' }));
    await expect(page.getByRole('heading', { name: 'Sedang aktif apa? · 6–8 tahun' })).toBeVisible();
    await expect(card(page, 'Do')).toBeVisible();
    await expect(card(page, "Don't")).toBeVisible();

    await page.getByRole('button', { name: 'Milestones', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'At 6–8 tahun, children often…' })).toBeVisible();

    expect(await storedChildren(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('with a child: tick and untick a milestone; future checkpoints cannot be ticked yet', async ({ page, errors }) => {
    await seedChildren(page, [ANA]);
    await go(page, '/development');
    const current = page.getByRole('button', { name: '6–9 bulan ★' });
    await expectChipActive(current);
    await expect(page.getByRole('heading', { name: 'By 6 bulan, most children can…' })).toBeVisible();
    await expect(page.getByText('0/12')).toBeVisible();

    const laugh = page.getByRole('checkbox', { name: 'Tertawa', exact: true });
    await expect(laugh).not.toBeChecked();
    await laugh.check();
    await expect(laugh).toBeChecked();
    await expect(page.getByText('1/12')).toBeVisible();
    let data = await stored(page);
    expect(data.parenting.children[0].milestones).toEqual({ 'm6-social-3': today() });

    await laugh.uncheck();
    await expect(laugh).not.toBeChecked();
    await expect(page.getByText('0/12')).toBeVisible();
    data = await stored(page);
    expect(data.parenting.children[0].milestones).toEqual({});

    // A checkpoint more than 3 months ahead: read-only with a hint.
    await page.getByRole('button', { name: '1–1¼ tahun (12–15 bulan)' }).click();
    await expect(page.getByText("★ = Ana's current stage.")).toBeVisible();
    await expect(page.getByRole('heading', { name: 'By 1 tahun, most children can…' })).toBeVisible();
    await expect(page.getByRole('checkbox')).toHaveCount(0);
    await expect(page.getByText('You can tick these from about 3 months before this age.')).toBeVisible();

    // Within 3 months ahead (9 months) it can be ticked.
    await page.getByRole('button', { name: '9–12 bulan' }).click();
    await expect(page.getByRole('checkbox').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('switching child jumps to that child’s current stage', async ({ page, errors }) => {
    await seedChildren(page, [ANA, BUDI], ANA.id);
    await go(page, '/development');
    await page.getByRole('button', { name: '15–18 tahun' }).click();
    await page.getByRole('button', { name: 'Budi · 3 tahun' }).click();
    await expectChipActive(page.getByRole('button', { name: '3–4 tahun ★' }));
    await expect(page.getByRole('heading', { name: 'By 3 tahun, most children can…' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('Parenting · Immunization', () => {
  test('without a child: schedule is read-only, supplements cannot be logged', async ({ page, errors }) => {
    await go(page, '/immunization');
    await expect(page.getByText('At birth', { exact: true })).toBeVisible();
    await expect(page.getByText(/^HB-0 · Hepatitis B/).first()).toBeVisible();
    await expect(page.getByRole('button', { name: /^HB-0 · / })).toHaveCount(0);
    await expect(page.getByLabel('Show doses already given')).toHaveCount(0);

    // Vaccine info expands and collapses.
    const info = card(page, 'About each vaccine').getByRole('button').first();
    await expect(info).toHaveAttribute('aria-expanded', 'false');
    await info.click();
    await expect(info).toHaveAttribute('aria-expanded', 'true');
    await expect(card(page, 'About each vaccine').getByText('HB-0', { exact: true })).toBeVisible();
    await info.click();
    await expect(info).toHaveAttribute('aria-expanded', 'false');

    await page.getByRole('button', { name: 'Vitamins & meds' }).click();
    await expect(card(page, 'Kapsul vitamin A')).toBeVisible();
    await expect(card(page, 'Routine checks')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log dose' })).toHaveCount(0);
    expect(await storedChildren(page)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('mark a dose given with a date, reject invalid dates, hide given doses, undo', async ({ page, errors }) => {
    await seedChildren(page, [ANA]);
    await go(page, '/immunization');
    const row = page.getByRole('button', { name: /^HB-0 · Hepatitis B/ });
    await expect(row).not.toContainText('Given');

    await row.click();
    const modal = dialog(page, 'HB-0 — Hepatitis B (HB-0)');
    const date = modal.getByLabel('Date given');
    const save = modal.getByRole('button', { name: 'Save' });
    await expect(date).toHaveValue(today());
    await expect(modal.getByRole('button', { name: 'Mark as not given' })).toHaveCount(0);

    // Before the birth date.
    await date.fill(daysFromToday(-400));
    await expect(modal.getByText('Pick a date between the birth date and today.')).toBeVisible();
    await expect(save).toBeDisabled();
    // In the future.
    await date.fill(daysFromToday(2));
    await expect(save).toBeDisabled();
    // Empty.
    await date.fill('');
    await expect(save).toBeDisabled();

    // Cancel does not save.
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    expect((await storedChildren(page))[0].vaccines).toEqual({});

    await row.click();
    await date.fill(ANA.birthDate);
    await expect(save).toBeEnabled();
    await save.click();
    await expect(toast(page, 'Vaccine recorded')).toBeVisible();
    await expect(modal).toBeHidden();
    const given = await formatInBrowser(page, ANA.birthDate);
    await expect(row).toContainText(`Given ${given}`);
    expect((await stored(page)).parenting.children[0].vaccines).toEqual({ 'hepb-0': ANA.birthDate });

    // Hide doses already given.
    await page.getByLabel('Show doses already given').uncheck();
    await expect(row).toHaveCount(0);
    await page.getByLabel('Show doses already given').check();
    await expect(row).toBeVisible();

    // Undo: cancel first, then confirm.
    await row.click();
    await expect(date).toHaveValue(ANA.birthDate);
    await modal.getByRole('button', { name: 'Mark as not given' }).click();
    await expect(confirmDialog(page)).toContainText('Date given for HB-0 — Hepatitis B (HB-0)');
    await confirmDialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeVisible();
    expect((await stored(page)).parenting.children[0].vaccines).toEqual({ 'hepb-0': ANA.birthDate });

    await modal.getByRole('button', { name: 'Mark as not given' }).click();
    await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(row).not.toContainText('Given');
    expect((await stored(page)).parenting.children[0].vaccines).toEqual({});
    expect(errors).toEqual([]);
  });

  test('supplements tab: log and remove vitamin A, record vitamin K once', async ({ page, errors }) => {
    await seedChildren(page, [ANA]);
    await go(page, '/immunization');
    await page.getByRole('button', { name: 'Vitamins & meds' }).click();
    await expectTabActive(page.getByRole('button', { name: 'Vitamins & meds' }));

    // Deworming starts at 12 months: no log button yet for a 6-month-old.
    const deworm = card(page, 'Obat cacing');
    await expect(deworm.getByText('Not yet — starts later.')).toBeVisible();
    await expect(deworm.getByRole('button', { name: 'Log dose' })).toHaveCount(0);

    const vitA = card(page, 'Kapsul vitamin A');
    await vitA.getByRole('button', { name: 'Log dose' }).click();
    const modal = dialog(page, 'Kapsul vitamin A');
    // Invalid date first.
    await modal.getByLabel('Date given').fill(daysFromToday(3));
    await expect(modal.getByRole('button', { name: 'Save' })).toBeDisabled();
    await modal.getByLabel('Date given').fill(today());
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(toast(page, 'Kapsul vitamin A recorded')).toBeVisible();

    const todayLabel = await formatInBrowser(page, today());
    const remove = vitA.getByRole('button', { name: `Remove ${todayLabel}` });
    await expect(vitA.getByText('Logged:')).toBeVisible();
    await expect(remove).toBeVisible();
    let data = await stored(page);
    expect(data.parenting.children[0].supplements).toEqual([expect.objectContaining({ supplementId: 'vitamin-a', date: today() })]);

    await remove.click();
    await confirmDialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(remove).toBeVisible();
    await remove.click();
    await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
    await expect(remove).toHaveCount(0);
    expect((await stored(page)).parenting.children[0].supplements).toEqual([]);

    // Vitamin K1 is a one-time item: log it, then the button offers "Change date".
    const vitK = card(page, 'Vitamin K1 (suntik saat lahir)');
    await expect(vitK.getByText('Not recorded.', { exact: false })).toBeVisible();
    await vitK.getByRole('button', { name: 'Log dose' }).click();
    const kModal = dialog(page, 'Vitamin K1 (suntik saat lahir)');
    await kModal.getByLabel('Date given').fill(ANA.birthDate);
    await kModal.getByRole('button', { name: 'Save' }).click();
    const birthLabel = await formatInBrowser(page, ANA.birthDate);
    await expect(vitK.getByText(`Given ${birthLabel}`)).toBeVisible();
    await expect(vitK.getByRole('button', { name: 'Change date' })).toBeVisible();

    // Changing the date keeps a single entry.
    await vitK.getByRole('button', { name: 'Change date' }).click();
    await kModal.getByLabel('Date given').fill(daysFromToday(-1));
    await kModal.getByRole('button', { name: 'Save' }).click();
    await expect(vitK.getByText(`Given ${await formatInBrowser(page, daysFromToday(-1))}`)).toBeVisible();
    data = await stored(page);
    const kEntries = data.parenting.children[0].supplements.filter((e: { supplementId: string }) => e.supplementId === 'vitamin-k1');
    expect(kEntries).toEqual([expect.objectContaining({ date: daysFromToday(-1) })]);
    expect(errors).toEqual([]);
  });
});

test.describe('Parenting · Growth', () => {
  test('without a child: reference table by sex and indicator; My child tab asks for a child', async ({ page, errors }) => {
    await go(page, '/growth');
    await expectTabActive(page.getByRole('button', { name: 'Normal ranges by age' }));
    const table = page.getByRole('table');
    await expect(card(page, 'Weight (BB/U)')).toBeVisible();
    await expect(table.getByRole('columnheader', { name: 'Median' })).toBeVisible();
    await expect(table.getByRole('row').nth(1)).toContainText('Lahir');
    const girlsRow = await table.getByRole('row').nth(1).innerText();

    await page.getByRole('button', { name: 'Boys', exact: true }).click();
    await expect(table.getByRole('row').nth(1)).not.toHaveText(girlsRow);

    await page.getByLabel('Indicator').selectOption('height');
    await expect(card(page, 'Length / height (TB/U)')).toBeVisible();
    await expect(page.getByText('Values in cm.')).toBeVisible();

    await page.getByLabel('Indicator').selectOption('head');
    await expect(card(page, 'Head circumference (LK/U)')).toBeVisible();

    await page.getByRole('button', { name: 'My child' }).click();
    await expect(page.getByText('No child yet')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add measurement' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('add, edit and delete a measurement with validation; chart renders', async ({ page, errors }) => {
    await seedChildren(page, [ANA]);
    await go(page, '/growth');
    await expectTabActive(page.getByRole('button', { name: "Ana's growth" }));
    await expect(page.getByText('No measurements yet')).toBeVisible();

    await page.getByRole('button', { name: 'Add measurement' }).click();
    const modal = dialog(page, 'Measure Ana');
    const save = modal.getByRole('button', { name: 'Save' });
    const weight = modal.getByLabel('Weight');
    const height = modal.getByLabel('Length / height');
    const head = modal.getByLabel('Head circumference');
    const date = modal.getByLabel('Date', { exact: false }).first();

    await expect(date).toHaveValue(today());
    // No values at all.
    await expect(save).toBeDisabled();
    // Out-of-range values, one at a time.
    await weight.fill('500');
    await expect(modal.getByText('Check the weight.')).toBeVisible();
    await expect(save).toBeDisabled();
    await weight.fill('0.1');
    await expect(save).toBeDisabled();
    await weight.fill('7.5');
    await expect(modal.getByText('Check the weight.')).toBeHidden();
    await expect(save).toBeEnabled();
    await height.fill('10');
    await expect(modal.getByText('Check the height.')).toBeVisible();
    await expect(save).toBeDisabled();
    await height.fill('67');
    await head.fill('100');
    await expect(modal.getByText('Check the value.')).toBeVisible();
    await expect(save).toBeDisabled();
    await head.fill('');
    // Dates outside birth..today.
    await date.fill(daysFromToday(1));
    await expect(modal.getByText('Pick a date between the birth date and today.')).toBeVisible();
    await expect(save).toBeDisabled();
    await date.fill(daysFromToday(-400));
    await expect(save).toBeDisabled();
    await date.fill(today());
    await modal.getByLabel('Note (optional)').fill('Posyandu');
    await save.click();

    await expect(toast(page, 'Measurement saved')).toBeVisible();
    const history = card(page, 'History');
    const entry = history.getByRole('button').first();
    await expect(entry).toContainText('7.5 kg · 67 cm');
    await expect(entry).toContainText('Posyandu');
    const chart = card(page, 'Growth chart');
    await expect(chart.locator('.recharts-surface').first()).toBeVisible();
    await expect(page.locator('p').getByText('Weight (BB/U)', { exact: true })).toBeVisible();
    await chart.getByLabel('Indicator').selectOption('height');
    await expect(chart.locator('.recharts-surface').first()).toBeVisible();

    let data = await stored(page);
    expect(data.parenting.children[0].measurements).toEqual([
      expect.objectContaining({ date: today(), weightKg: 7.5, heightCm: 67, note: 'Posyandu' }),
    ]);
    expect(data.parenting.children[0].measurements[0].headCm).toBeUndefined();

    // A second measurement on the same date warns that it replaces the first.
    await page.getByRole('button', { name: 'Add measurement' }).click();
    await expect(modal.getByText('A measurement already exists for this date and will be replaced.')).toBeVisible();
    await modal.getByRole('button', { name: 'Cancel' }).click();

    // Edit.
    await entry.click();
    const edit = dialog(page, 'Edit measurement');
    await expect(edit.getByLabel('Weight')).toHaveValue('7.5');
    await edit.getByLabel('Weight').fill('7.8');
    await edit.getByLabel('Weight').fill('');
    await edit.getByLabel('Length / height').fill('');
    await expect(edit.getByRole('button', { name: 'Save' })).toBeDisabled();
    await edit.getByLabel('Weight').fill('7.8');
    await edit.getByLabel('Length / height').fill('68');
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(entry).toContainText('7.8 kg · 68 cm');
    data = await stored(page);
    expect(data.parenting.children[0].measurements).toHaveLength(1);
    expect(data.parenting.children[0].measurements[0]).toMatchObject({ weightKg: 7.8, heightCm: 68 });

    // Delete: cancel, then confirm.
    await entry.click();
    await edit.getByRole('button', { name: 'Delete' }).click();
    await expect(confirmDialog(page)).toContainText('This measurement');
    await confirmDialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(edit).toBeVisible();
    await edit.getByRole('button', { name: 'Delete' }).click();
    await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
    await expect(toast(page, 'Measurement deleted')).toBeVisible();
    await expect(page.getByText('No measurements yet')).toBeVisible();
    expect((await stored(page)).parenting.children[0].measurements).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('reference tab highlights the child’s age row', async ({ page, errors }) => {
    await seedChildren(page, [BUDI]);
    await go(page, '/growth');
    await page.getByRole('button', { name: 'Normal ranges by age' }).click();
    // Budi is a boy: the sex picker starts on Boys.
    await expect(page.getByRole('button', { name: 'Boys', exact: true })).toHaveClass(/bg-raised/);
    const highlighted = page.getByRole('row').filter({ has: page.locator('td') }).and(page.locator('tr.bg-brand-50'));
    await expect(highlighted).toHaveCount(1);
    await expect(highlighted).toContainText('3 thn');
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Spiritual · Bible
// ---------------------------------------------------------------------------------------------

const readerTitle = (page: import('@playwright/test').Page, text: string) =>
  page.getByRole('button', { name: text, exact: true });

test.describe('Spiritual · Bible', () => {
  test('book picker: search, change book and chapter, back and close', async ({ page, errors }) => {
    await go(page, '/bible');
    await expect(readerTitle(page, 'Matius 1')).toBeVisible();
    await expect(page.locator('[data-verse="1"]')).toBeVisible();

    await readerTitle(page, 'Matius 1').click();
    const picker = dialog(page, 'Choose a book');
    await expect(picker.getByRole('heading', { name: 'Choose a book' })).toBeVisible();

    // Search with and without results.
    await picker.getByLabel('Search book').fill('yoh');
    await expect(picker.getByRole('button', { name: 'Yohanes', exact: true })).toBeVisible();
    await expect(picker.getByRole('button', { name: 'Matius', exact: true })).toHaveCount(0);
    await picker.getByLabel('Search book').fill('zzzz');
    await expect(picker.getByRole('heading', { level: 3 })).toHaveCount(0);
    await picker.getByLabel('Search book').fill('luke');

    await picker.getByRole('button', { name: 'Lukas', exact: true }).click();
    const chapters = dialog(page, 'Choose a chapter');
    await expect(chapters.getByRole('heading', { name: 'Lukas' })).toBeVisible();
    await expect(chapters.getByRole('button', { name: '24', exact: true })).toBeVisible();
    await expect(chapters.getByRole('button', { name: '25', exact: true })).toHaveCount(0);

    // Back to all books (search is kept), then pick again.
    await chapters.getByRole('button', { name: 'All books' }).click();
    await expect(picker.getByRole('heading', { name: 'Choose a book' })).toBeVisible();
    await picker.getByRole('button', { name: 'Lukas', exact: true }).click();
    await chapters.getByRole('button', { name: '2', exact: true }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(readerTitle(page, 'Lukas 2')).toBeVisible();
    expect((await stored(page)).bible).toMatchObject({ bookId: 'LUK', chapter: 2, verse: 1 });

    // Close (×) without choosing changes nothing and resets the search.
    await readerTitle(page, 'Lukas 2').click();
    await picker.getByLabel('Search book').fill('kej');
    await picker.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(readerTitle(page, 'Lukas 2')).toBeVisible();
    await readerTitle(page, 'Lukas 2').click();
    await expect(picker.getByLabel('Search book')).toHaveValue('');
    await picker.getByRole('button', { name: 'Close' }).click();
    expect(errors).toEqual([]);
  });

  test('previous / next chapter, and the first chapter of the Bible has no previous', async ({ page, errors }) => {
    await go(page, '/bible');
    await page.getByRole('button', { name: 'Next chapter' }).click();
    await expect(readerTitle(page, 'Matius 2')).toBeVisible();
    expect((await stored(page)).bible).toMatchObject({ bookId: 'MAT', chapter: 2 });
    await page.getByRole('button', { name: 'Previous chapter' }).click();
    await expect(readerTitle(page, 'Matius 1')).toBeVisible();
    // Crossing into the previous book.
    await page.getByRole('button', { name: 'Previous chapter' }).click();
    await expect(page.getByRole('button', { name: /^Maleakhi \d+$/ })).toBeVisible();

    // Bottom Next button works too.
    await page.getByRole('button', { name: 'Next', exact: true }).click();
    await expect(readerTitle(page, 'Matius 1')).toBeVisible();

    // Genesis 1: previous is disabled.
    await readerTitle(page, 'Matius 1').click();
    await page.getByRole('dialog').getByLabel('Search book').fill('Kejadian');
    await page.getByRole('dialog').getByRole('button', { name: 'Kejadian', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: '1', exact: true }).click();
    await expect(readerTitle(page, 'Kejadian 1')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Previous chapter' })).toBeDisabled();
    await expect(page.getByRole('button', { name: 'Previous', exact: true })).toBeDisabled();
    expect(errors).toEqual([]);
  });

  test('switch version; a Deuterocanonical book offers WEB-C in a Protestant version', async ({ page, errors }) => {
    await go(page, '/bible');
    await page.getByRole('button', { name: 'WEB-C · EN' }).click();
    await expect(readerTitle(page, 'Matthew 1')).toBeVisible();
    await expect(page.locator('[data-verse="1"]')).toContainText(/genealogy/i);
    expect((await stored(page)).bible.versionId).toBe('webc');

    await page.getByRole('button', { name: 'BSB · EN' }).click();
    await expect(readerTitle(page, 'Matthew 1')).toBeVisible();
    expect((await stored(page)).bible.versionId).toBe('bsb');

    await page.getByRole('button', { name: 'AYT · ID' }).click();
    await expect(readerTitle(page, 'Matius 1')).toBeVisible();

    // Tobit is not in AYT.
    await readerTitle(page, 'Matius 1').click();
    await page.getByRole('dialog').getByLabel('Search book').fill('Tobit');
    await expect(page.getByRole('dialog').getByText('not in AYT')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: /Tobit/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: '1', exact: true }).click();
    await expect(page.getByText('is a Deuterocanonical book', { exact: false })).toBeVisible();
    await expect(page.locator('[data-verse]')).toHaveCount(0);
    await page.getByRole('button', { name: 'Read in WEB-C (English)' }).click();
    await expect(readerTitle(page, 'Tobit 1')).toBeVisible();
    await expect(page.locator('[data-verse="1"]')).toBeVisible();
    expect((await stored(page)).bible).toMatchObject({ versionId: 'webc', bookId: 'TOB', chapter: 1 });
    expect(errors).toEqual([]);
  });

  test('select verses, highlight, change and remove the highlight', async ({ page, errors }) => {
    await go(page, '/bible');
    const v1 = page.locator('[data-verse="1"]');
    const v3 = page.locator('[data-verse="3"]');

    // Select and deselect.
    await v1.click();
    await expect(v1).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByText('Mat 1:1', { exact: true })).toBeVisible();
    await v1.click();
    await expect(v1).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Highlight yellow' })).toHaveCount(0);

    // Clear selection button.
    await v1.click();
    await page.getByRole('button', { name: 'Clear selection' }).click();
    await expect(v1).toHaveAttribute('aria-pressed', 'false');
    expect(await storedNotes(page)).toEqual({});

    // Highlight a range.
    await v1.click();
    await v3.click();
    await expect(page.getByText('Mat 1:1–3', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Highlight yellow' }).click();
    await expect(page.getByRole('button', { name: 'Highlight yellow' })).toHaveCount(0);
    await expect(v1.locator('> span')).toHaveClass(/bg-hl-yellow/);
    await expect(v3.locator('> span')).toHaveClass(/bg-hl-yellow/);
    await expect(page.locator('[data-verse="2"] > span')).not.toHaveClass(/bg-hl-/);
    let notes = (await stored(page)).bible.notes;
    expect(Object.keys(notes).sort()).toEqual(['MAT.1.1', 'MAT.1.3']);
    expect(notes['MAT.1.1'].color).toBe('yellow');

    // Change color.
    await v1.click();
    await page.getByRole('button', { name: 'Highlight green' }).click();
    await expect(v1.locator('> span')).toHaveClass(/bg-hl-green/);
    expect((await stored(page)).bible.notes['MAT.1.1'].color).toBe('green');

    // Remove highlight.
    await v1.click();
    await v3.click();
    await page.getByRole('button', { name: 'Remove highlight' }).click();
    await expect(v1.locator('> span')).not.toHaveClass(/bg-hl-/);
    notes = (await stored(page)).bible.notes;
    expect(notes).toEqual({});
    expect(errors).toEqual([]);
  });

  test('add, edit and delete a verse comment', async ({ page, errors }) => {
    await go(page, '/bible');
    const v2 = page.locator('[data-verse="2"]');
    await v2.click();
    await page.getByRole('button', { name: 'Comment', exact: true }).click();
    const modal = dialog(page, 'Add comment');
    await expect(modal.getByText('Mat 1:2')).toBeVisible();
    const save = modal.getByRole('button', { name: 'Save' });
    await expect(save).toBeDisabled();
    await modal.getByLabel('Comment').fill('   ');
    await expect(save).toBeDisabled();
    await expect(modal.getByRole('button', { name: 'Delete' })).toHaveCount(0);

    // Cancel saves nothing.
    await modal.getByLabel('Comment').fill('Not this one');
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    await expect(page.getByRole('button', { name: 'Comment on verse 2', exact: true })).toHaveCount(0);

    await page.getByRole('button', { name: 'Comment', exact: true }).click();
    await modal.getByLabel('Comment').fill('  Abraham believed  ');
    await save.click();
    await expect(modal).toBeHidden();
    const marker = page.getByRole('button', { name: 'Comment on verse 2', exact: true });
    await expect(marker).toBeVisible();
    expect((await stored(page)).bible.notes['MAT.1.2']).toMatchObject({ comment: 'Abraham believed' });

    // Edit.
    await marker.click();
    const edit = dialog(page, 'Edit comment');
    await expect(edit.getByLabel('Comment')).toHaveValue('Abraham believed');
    await edit.getByLabel('Comment').fill('Abraham believed God');
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(edit).toBeHidden();
    expect((await stored(page)).bible.notes['MAT.1.2'].comment).toBe('Abraham believed God');
    // Opening the comment does not select the verse.
    await expect(v2).toHaveAttribute('aria-pressed', 'false');

    // Delete: cancel, then confirm.
    await marker.click();
    await edit.getByRole('button', { name: 'Delete' }).click();
    await expect(confirmDialog(page)).toContainText('Comment on Mat 1:2');
    await confirmDialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(edit).toBeVisible();
    await edit.getByRole('button', { name: 'Delete' }).click();
    await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(marker).toHaveCount(0);
    expect((await stored(page)).bible.notes).toEqual({});
    expect(errors).toEqual([]);
  });

  test('comment on a verse range keeps the range', async ({ page, errors }) => {
    await go(page, '/bible');
    await page.locator('[data-verse="4"]').click();
    await page.locator('[data-verse="6"]').click();
    await page.getByRole('button', { name: 'Comment', exact: true }).click();
    const modal = dialog(page, 'Add comment');
    await expect(modal.getByText('Mat 1:4–6')).toBeVisible();
    await modal.getByLabel('Comment').fill('Genealogy');
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('button', { name: 'Comment on verse 4', exact: true })).toBeVisible();
    expect((await stored(page)).bible.notes['MAT.1.4']).toMatchObject({ comment: 'Genealogy', commentEndVerse: 6 });
    expect(errors).toEqual([]);
  });

  test('notes list: empty state', async ({ page, errors }) => {
    await go(page, '/bible?tab=notes');
    await expect(page.getByText('No highlights or comments yet')).toBeVisible();
    await expect(page.getByLabel('Search notes')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('notes list with notes: filters, search with/without results, open and delete', async ({ page, errors }) => {
    const now = new Date().toISOString();
    await seed(page, {
      bible: {
        versionId: 'ayt',
        bookId: 'MAT',
        chapter: 1,
        verse: 1,
        notes: {
          'MAT.1.1': { color: 'yellow', updatedAt: now },
          'MAT.1.5': { comment: 'Rahab faith', updatedAt: now },
          'JOH.3.16': { color: 'blue', updatedAt: now },
        },
      },
    });
    await go(page, '/bible');
    await page.getByRole('button', { name: 'Highlights & notes' }).click();
    await expect(page).toHaveURL(/tab=notes/);
    await expect(page.getByText('3 notes')).toBeVisible();
    // Verse preview loads.
    await expect(page.getByText('Kitab silsilah Yesus Kristus', { exact: false })).toBeVisible();

    await page.getByRole('button', { name: 'With comment' }).click();
    await expect(page.getByText('1 note', { exact: true })).toBeVisible();
    await expect(page.getByText('Rahab faith')).toBeVisible();
    await page.getByRole('button', { name: 'Yellow' }).click();
    await expect(page.getByText('1 note', { exact: true })).toBeVisible();
    await expect(page.getByText('Mat 1:1', { exact: true })).toBeVisible();
    // Clicking the active color again shows all.
    await page.getByRole('button', { name: 'Yellow' }).click();
    await expect(page.getByText('3 notes')).toBeVisible();
    await page.getByRole('button', { name: 'Pink' }).click();
    await expect(page.getByText('0 notes')).toBeVisible();
    await page.getByRole('button', { name: 'All', exact: true }).click();

    await page.getByLabel('Search notes').fill('rahab');
    await expect(page.getByText('1 note', { exact: true })).toBeVisible();
    await page.getByLabel('Search notes').fill('qqqzzz');
    await expect(page.getByText('0 notes')).toBeVisible();
    await page.getByLabel('Search notes').fill('');
    await expect(page.getByText('3 notes')).toBeVisible();

    // Delete the yellow highlight: cancel first.
    const yellowCard = page.locator('section').filter({ hasText: 'Mat 1:1' }).filter({ hasNotText: 'Rahab' });
    await yellowCard.getByRole('button', { name: 'Delete' }).click();
    await expect(confirmDialog(page)).toContainText('Highlight on Mat 1:1');
    await confirmDialog(page).getByRole('button', { name: 'Cancel' }).click();
    await expect(page.getByText('3 notes')).toBeVisible();
    await yellowCard.getByRole('button', { name: 'Delete' }).click();
    await confirmDialog(page).getByRole('button', { name: 'Delete' }).click();
    await expect(page.getByText('2 notes')).toBeVisible();
    expect(Object.keys((await stored(page)).bible.notes).sort()).toEqual(['JOH.3.16', 'MAT.1.5']);

    // Open a note in the reader.
    await page.getByRole('button', { name: /Yoh 3:16/ }).click();
    await expect(readerTitle(page, 'Yohanes 3')).toBeVisible();
    await expect(page).not.toHaveURL(/tab=notes/);
    expect((await stored(page)).bible).toMatchObject({ bookId: 'JOH', chapter: 3, verse: 16 });
    await expect(page.locator('[data-verse="16"] > span')).toHaveClass(/bg-hl-blue/);
    expect(errors).toEqual([]);
  });

  test('By topic: search with/without results, group chips, open a topic and jump to the verse', async ({ page, errors }) => {
    await go(page, '/bible');
    await page.getByRole('button', { name: 'By topic' }).click();
    await expect(page).toHaveURL(/tab=topics/);
    const count = page.getByText(/^\d+ topics?$/);
    const total = Number((await count.innerText()).split(' ')[0]);
    expect(total).toBeGreaterThan(10);

    await page.getByLabel('Search topics').fill('ditinggalkan');
    await expect(page.getByRole('button', { name: /Saat merasa ditinggalkan/ })).toBeVisible();
    await page.getByLabel('Search topics').fill('xqzxqz');
    await expect(page.getByText('No topics match')).toBeVisible();
    await expect(page.getByText('0 topics')).toBeVisible();
    await page.getByLabel('Search topics').fill('');

    await page.getByRole('button', { name: 'Perasaan', exact: true }).click();
    const perasaan = Number((await count.innerText()).split(' ')[0]);
    expect(perasaan).toBeLessThan(total);
    await expect(page.getByRole('button', { name: /Saat merasa ditinggalkan/ })).toBeVisible();
    await page.getByRole('button', { name: 'Syukur & Sukacita', exact: true }).click();
    await expect(page.getByRole('button', { name: /Saat merasa ditinggalkan/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Semua', exact: true }).click();
    await expect(count).toHaveText(`${total} topics`);

    await page.getByRole('button', { name: /Saat merasa ditinggalkan/ }).click();
    const modal = dialog(page, 'Saat merasa ditinggalkan');
    await expect(modal.getByText('Mzm 27:10').first()).toBeVisible();
    // Version switch inside the modal updates the saved version.
    await modal.getByRole('button', { name: 'WEB-C', exact: true }).click();
    expect((await stored(page)).bible.versionId).toBe('webc');
    await modal.getByRole('link', { name: 'Open in Bible' }).first().click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(readerTitle(page, 'Psalms 27')).toBeVisible();
    await expect(page).not.toHaveURL(/ref=/);
    expect((await stored(page)).bible).toMatchObject({ bookId: 'PSA', chapter: 27, verse: 10 });

    // Close (×) on a topic.
    await page.getByRole('button', { name: 'By topic' }).click();
    await page.getByRole('button', { name: /Saat merasa ditinggalkan/ }).click();
    await modal.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('deep link #/bible?ref=LUK.1.26 opens the passage; an invalid ref is ignored', async ({ page, errors }) => {
    await go(page, '/bible?ref=LUK.1.26');
    await expect(readerTitle(page, 'Lukas 1')).toBeVisible();
    await expect(page.locator('[data-verse="26"]')).toBeInViewport();
    await expect(page).not.toHaveURL(/ref=/);
    expect((await stored(page)).bible).toMatchObject({ bookId: 'LUK', chapter: 1, verse: 26 });

    await go(page, '/bible?ref=XYZ.1.1');
    await expect(readerTitle(page, 'Lukas 1')).toBeVisible();
    await expect(page).not.toHaveURL(/ref=/);
    expect((await stored(page)).bible).toMatchObject({ bookId: 'LUK', chapter: 1 });

    await go(page, '/bible?ref=LUK.0.1');
    await expect(readerTitle(page, 'Lukas 1')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Spiritual · Daily readings & saints
// ---------------------------------------------------------------------------------------------

test.describe('Spiritual · Daily readings', () => {
  test('change date with next / previous / picker / Today', async ({ page, errors }) => {
    await go(page, '/readings');
    const picker = page.getByLabel('Pick date');
    await expect(page.getByText('Today', { exact: true }).first()).toBeVisible();
    await expect(picker).toHaveValue(today());
    await expect(page.getByText('Bacaan Pertama').first()).toBeVisible();

    await page.getByRole('button', { name: 'Next day' }).click();
    const tomorrow = daysFromToday(1);
    await expect(page).toHaveURL(new RegExp(`date=${tomorrow}`));
    await expect(picker).toHaveValue(tomorrow);
    await expect(page.getByText(await formatInBrowser(page, tomorrow, true))).toBeVisible();

    await page.getByRole('button', { name: 'Previous day' }).click();
    await page.getByRole('button', { name: 'Previous day' }).click();
    await expect(picker).toHaveValue(daysFromToday(-1));

    await picker.fill('2026-12-25');
    await expect(page).toHaveURL(/date=2026-12-25/);
    await expect(page.getByText('Hari Raya Natal', { exact: true })).toBeVisible();

    // Today button returns and clears the param.
    await page.getByRole('button', { name: 'Today', exact: true }).click();
    await expect(picker).toHaveValue(today());
    await expect(page).not.toHaveURL(/date=/);

    // Next 7 days list.
    const week = card(page, 'Next 7 days');
    await week.getByRole('button').nth(2).click();
    await expect(picker).toHaveValue(daysFromToday(3));

    // Garbage date param → today.
    await go(page, '/readings?date=garbage');
    await expect(picker).toHaveValue(today());
    expect(errors).toEqual([]);
  });

  // Regression test for a bug found in the v1.0.0 baseline (docs/test-reports/v1.0.0).
  test('an impossible date in the URL falls back to today', async ({ page, errors }) => {
    await go(page, '/readings?date=2026-13-45');
    await expect(page.getByLabel('Pick date')).toHaveValue(today(), { timeout: 3000 });
    await expect(page.getByText(/undefined/)).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('several Masses and alternative readings; version switch; open in Bible', async ({ page, errors }) => {
    await go(page, '/readings?date=2026-12-25');
    const vigil = page.getByRole('button', { name: 'Misa Vigili' });
    const night = page.getByRole('button', { name: 'Misa Malam' });
    await expectChipActive(vigil);
    await expect(page.getByRole('button', { name: 'Misa Fajar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Misa Siang' })).toBeVisible();
    const first = card(page, 'Bacaan Pertama');
    await expect(first.getByText('Yes 62:1–5')).toBeVisible();

    // Alternative gospel (longer / shorter form).
    const gospel = page.locator('section').filter({ has: page.getByRole('button', { name: 'atau Mat 1:18–25' }) });
    await expectChipActive(gospel.getByRole('button', { name: 'Mat 1:1–25', exact: true }));
    await gospel.getByRole('button', { name: 'atau Mat 1:18–25' }).click();
    await expectChipActive(gospel.getByRole('button', { name: 'atau Mat 1:18–25' }));
    await expect(gospel.locator('header')).toContainText('Mat 1:18–25');
    await expect(gospel.locator('header')).not.toContainText('Mat 1:1–25');

    await night.click();
    await expectChipActive(night);
    await expectChipActive(vigil, false);
    await expect(first.getByText('Yes 9:2–7')).toBeVisible();
    await expect(page.getByRole('button', { name: 'atau Mat 1:18–25' })).toHaveCount(0);

    // Version switch is shared with the Bible.
    await page.getByRole('button', { name: 'WEB-C', exact: true }).click();
    expect((await stored(page)).bible.versionId).toBe('webc');
    await expect(first.getByText(/people who walked in darkness/i)).toBeVisible();

    await first.getByRole('link', { name: 'Open in Bible' }).click();
    await expect(page).toHaveURL(/#\/bible/);
    await expect(page.getByRole('button', { name: /^Isaiah 9$/ })).toBeVisible();
    expect((await stored(page)).bible).toMatchObject({ bookId: 'ISA', chapter: 9 });
    expect(errors).toEqual([]);
  });

  test('saint of the day opens its story', async ({ page, errors }) => {
    await go(page, '/readings?date=2026-01-17');
    await page.getByRole('button', { name: /St\. Antonius, Abas/ }).click();
    const modal = dialog(page, 'Kisah hidup');
    await expect(modal.getByRole('heading', { name: 'St. Antonius, Abas' })).toBeVisible();
    await expect(modal.getByText('Yang bisa diteladani')).toBeVisible();
    await expect(modal.getByText('17 Januari')).toBeVisible();
    await modal.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('Saints tab: search with and without results, month chips, open a saint', async ({ page, errors }) => {
    await go(page, '/readings');
    await page.getByRole('button', { name: 'Saints', exact: true }).click();
    await expect(page).toHaveURL(/tab=saints/);
    const count = page.getByText(/^\d+ saints?$/);
    await expect(count).toBeVisible();
    const total = Number((await count.innerText()).split(' ')[0]);
    expect(total).toBeGreaterThan(100);

    await page.getByLabel('Search saints').fill('fransiskus');
    await expect(page.getByRole('button', { name: /St\. Fransiskus de Sales/ })).toBeVisible();
    const found = Number((await count.innerText()).split(' ')[0]);
    expect(found).toBeGreaterThan(0);
    expect(found).toBeLessThan(total);

    await page.getByLabel('Search saints').fill('zzxxqq');
    await expect(page.getByText('No saints match')).toBeVisible();
    await expect(count).toHaveText('0 saints');
    await page.getByLabel('Search saints').fill('');

    // Month filter: toggle on and off.
    await page.getByRole('button', { name: 'Oktober', exact: true }).click();
    const october = Number((await count.innerText()).split(' ')[0]);
    expect(october).toBeLessThan(total);
    await expect(page.locator('main .grid > button').first()).toContainText('Oktober');
    await expect(page.getByRole('button', { name: /St\. Fransiskus de Sales/ })).toHaveCount(0);
    await page.getByRole('button', { name: 'Oktober', exact: true }).click();
    await expect(count).toHaveText(`${total} saints`);

    await page.getByLabel('Search saints').fill('sales');
    await page.getByRole('button', { name: /St\. Fransiskus de Sales/ }).click();
    const modal = dialog(page, 'Kisah hidup');
    await expect(modal.getByRole('heading', { name: 'St. Fransiskus de Sales' })).toBeVisible();
    await expect(modal.getByText('Sumber:')).toBeVisible();
    await modal.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await page.getByRole('button', { name: 'Readings', exact: true }).click();
    await expect(page).not.toHaveURL(/tab=saints/);
    await expect(page.getByLabel('Pick date')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------
// Spiritual · Prayers & rosary
// ---------------------------------------------------------------------------------------------

test.describe('Spiritual · Prayers', () => {
  test('search with and without results, category chips, open a prayer', async ({ page, errors }) => {
    await go(page, '/prayers');
    const count = page.getByText(/^\d+ prayers?$/);
    const cards = page.locator('main .grid > button');
    const total = Number((await count.innerText()).split(' ')[0]);
    await expect(cards).toHaveCount(total);

    await page.getByLabel('Search prayers').fill('salam maria');
    await expect(cards.first()).toContainText('Salam Maria');
    await page.getByLabel('Search prayers').fill('xyzzyq');
    await expect(page.getByText('No prayers match')).toBeVisible();
    await expect(count).toHaveText('0 prayers');
    await expect(cards).toHaveCount(0);
    await page.getByLabel('Search prayers').fill('');
    await expect(cards).toHaveCount(total);

    // Category chip filters; clicking it again shows all.
    const daily = page.getByRole('button', { name: 'Doa Harian', exact: true });
    await daily.click();
    await expectChipActive(daily);
    const dailyCount = Number((await count.innerText()).split(' ')[0]);
    expect(dailyCount).toBeGreaterThan(0);
    expect(dailyCount).toBeLessThan(total);
    await expect(cards).toHaveCount(dailyCount);
    for (const text of await cards.allInnerTexts()) expect(text).toContain('Doa Harian');
    // Search within a category that has no match.
    await page.getByLabel('Search prayers').fill('salam maria');
    await expect(page.getByText('No prayers match')).toBeVisible();
    await page.getByLabel('Search prayers').fill('');
    await daily.click();
    await expectChipActive(page.getByRole('button', { name: 'All', exact: true }));
    await expect(cards).toHaveCount(total);

    // Open a prayer.
    await page.getByRole('button', { name: /^Bapa Kami/ }).click();
    const modal = dialog(page, 'Bapa kami yang ada di surga');
    await expect(modal.getByRole('heading', { name: 'Bapa Kami' })).toBeVisible();
    await expect(modal.getByText('Doa Pokok')).toBeVisible();
    const sources = modal.locator('details');
    if (await sources.count()) {
      await sources.locator('summary').click();
      await expect(sources.getByRole('link').first()).toBeVisible();
    }
    await modal.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Personal prayers show answer boxes.
    await page.getByRole('button', { name: 'Doa Pribadi', exact: true }).click();
    await cards.first().click();
    await expect(page.getByRole('dialog').getByText('Doa Pribadi')).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    await page.getByLabel('Search prayers').fill('aku merasa');
    await cards.first().click();
    await expect(page.getByRole('dialog').getByRole('img', { name: 'Your own answer' }).first()).toBeVisible();
    await page.getByRole('dialog').getByRole('button', { name: 'Close' }).click();
    expect(errors).toEqual([]);
  });
});

test.describe('Spiritual · Rosary', () => {
  const SETS = [
    { tab: 'Gembira', id: 'joyful', title: 'Peristiwa Gembira', days: 'Mon & Sat' },
    { tab: 'Terang', id: 'luminous', title: 'Peristiwa Terang', days: 'Thu' },
    { tab: 'Sedih', id: 'sorrowful', title: 'Peristiwa Sedih', days: 'Tue & Fri' },
    { tab: 'Mulia', id: 'glorious', title: 'Peristiwa Mulia', days: 'Wed & Sun' },
  ];

  test('today’s mysteries by default; each set lists five mysteries with images', async ({ page, errors }) => {
    await go(page, '/rosary');
    // Mon = 0 … Sun = 6 (lib/date weekdayIndex).
    const weekday = (new Date().getDay() + 6) % 7;
    const todaySet = [
      SETS[0], // Mon
      SETS[2], // Tue
      SETS[3], // Wed
      SETS[1], // Thu
      SETS[2], // Fri
      SETS[0], // Sat
      SETS[3], // Sun
    ][weekday];
    await expect(page.getByText(`Today's mysteries: ${todaySet.title}.`)).toBeVisible();
    await expect(page.getByRole('heading', { name: todaySet.title, level: 2 })).toBeVisible();
    await expectTabActive(page.getByRole('button', { name: todaySet.tab, exact: true }));

    for (const set of SETS) {
      await page.getByRole('button', { name: set.tab, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`set=${set.id}`));
      await expect(page.getByRole('heading', { name: set.title, level: 2 })).toBeVisible();
      await expect(page.getByText(`Prayed on ${set.days}`)).toBeVisible();
      await expect(page.getByRole('heading', { level: 3 })).toHaveCount(5);
      await expect(page.getByRole('link', { name: /^Read / })).toHaveCount(5);
    }

    const img = page.locator('main img').first();
    await img.scrollIntoViewIfNeeded();
    await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);

    // Unknown set in the URL falls back to today's set.
    await go(page, '/rosary?set=nope');
    await expect(page.getByRole('heading', { name: todaySet.title, level: 2 })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('how-to steps open prayers; a mystery link opens the passage in the Bible', async ({ page, errors }) => {
    await go(page, '/rosary?set=joyful');
    const toggle = page.getByRole('button', { name: /How to pray the rosary/ });
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    const steps = page.locator('main ol li');
    expect(await steps.count()).toBeGreaterThan(3);

    const chip = steps.first().getByRole('button').first();
    const name = (await chip.innerText()).trim();
    await chip.click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByRole('heading', { name, exact: true })).toBeVisible();
    await modal.getByRole('button', { name: 'Close' }).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(steps).toHaveCount(0);

    await page.getByRole('link', { name: 'Read Luk 1:26–38' }).click();
    await expect(page).toHaveURL(/#\/bible$/);
    await expect(readerTitle(page, 'Lukas 1')).toBeVisible();
    expect((await stored(page)).bible).toMatchObject({ bookId: 'LUK', chapter: 1, verse: 26 });
    expect(errors).toEqual([]);
  });
});
