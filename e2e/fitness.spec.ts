import { expect, test } from './fixtures';
import { PROFILE, confirmButton, dateKey, dialog, displayDate, go, readData, seedData, seedProfile, toast, visible } from './helpers-fitness';
import type { Locator, Page } from '@playwright/test';

// Fitness module: Dashboard, Workouts, Weight, Profile, BMI and the Settings actions (theme, sample data, delete all).
// Every test starts with empty storage (fresh browser context).

const saveProfile = (page: Page) => visible(page.getByRole('button', { name: 'Save profile' })).click();
const field = (page: Page, label: RegExp) => page.getByLabel(label);
/**
 * A Segmented option by its text. (Inside a Field <label>, the first option button takes the label's accessible
 * name, so role+name lookups are ambiguous.)
 */
const segment = (scope: Page | Locator, text: string) =>
  scope.locator('button').filter({ hasText: new RegExp(`^${text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}$`) });

/** Fills the "About you" + "Goal" fields of the profile form. */
const fillProfile = async (page: Page, values: { name?: string; birthDate?: string; height?: string; weight?: string; target?: string }) => {
  if (values.name !== undefined) await field(page, /^Name/).fill(values.name);
  if (values.birthDate !== undefined) await field(page, /^Birth date/).fill(values.birthDate);
  if (values.height !== undefined) await field(page, /^Height/).fill(values.height);
  if (values.weight !== undefined) await field(page, /^(Current|Starting) weight/).fill(values.weight);
  if (values.target !== undefined) await field(page, /^Target weight/).fill(values.target);
};

const storedProfile = async (page: Page) => (await readData(page))?.profile ?? null;

// ---------------------------------------------------------------- Profile

test.describe('Profile', () => {
  test('creates a profile through the form', async ({ page, errors }) => {
    await go(page, '/profile');
    await expect(page.getByRole('heading', { name: 'Set up your profile' })).toBeVisible();
    await expect(page.getByText('Fill in your height, weight and target')).toBeVisible();

    await fillProfile(page, { name: '  Rina Test  ', birthDate: '1992-03-10', height: '160', weight: '68', target: '60' });
    await segment(page, 'Male').click();
    await field(page, /^Activity level/).selectOption('moderate');
    await field(page, /^Planned loss per week/).selectOption('0.75');
    await field(page, /^Foods to avoid/).fill('Shrimp,  peanut ,');
    // Live preview appears once the draft is valid.
    await expect(page.getByText('Updates as you edit')).toBeVisible();
    await saveProfile(page);

    await expect(toast(page, 'Profile created — your plan is ready')).toBeVisible();
    await expect(page).toHaveURL(/#\/dashboard$/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Rina Test');

    const data = await readData(page);
    expect(data.profile).toMatchObject({
      name: 'Rina Test',
      sex: 'male',
      birthDate: '1992-03-10',
      heightCm: 160,
      startWeightKg: 68,
      targetWeightKg: 60,
      weeklyRateKg: 0.75,
      activityLevel: 'moderate',
      goal: 'lose',
      excludedKeywords: ['shrimp', 'peanut'],
    });
    // First setup seeds the weight log with the starting weight.
    expect(data.weights).toHaveLength(1);
    expect(data.weights[0]).toMatchObject({ date: dateKey(), weightKg: 68 });
    expect(errors).toEqual([]);
  });

  test('empty form shows every required-field error and saves nothing', async ({ page, errors }) => {
    await go(page, '/profile');
    await field(page, /^Birth date/).fill('');
    await saveProfile(page);
    await expect(page.getByText('Name is required')).toBeVisible();
    await expect(page.getByText('Enter a height between 100 and 250 cm')).toBeVisible();
    await expect(page.getByText('Enter a weight between 30 and 300 kg')).toHaveCount(2);
    await expect(page.getByText('Birth date is required')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Set up your profile' })).toBeVisible();
    await expect(page).toHaveURL(/#\/profile$/);
    expect(await storedProfile(page)).toBeNull();
    expect(errors).toEqual([]);
  });

  test('errors appear only after the first save attempt and clear when fixed', async ({ page, errors }) => {
    await go(page, '/profile');
    await fillProfile(page, { height: '50' });
    await expect(page.getByText('Enter a height between 100 and 250 cm')).toHaveCount(0);
    await saveProfile(page);
    await expect(page.getByText('Enter a height between 100 and 250 cm')).toBeVisible();
    await fillProfile(page, { height: '170' });
    await expect(page.getByText('Enter a height between 100 and 250 cm')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  const invalidCases: { title: string; values: Parameters<typeof fillProfile>[1]; goal?: string; error: string }[] = [
    { title: 'whitespace-only name', values: { name: '   ' }, error: 'Name is required' },
    { title: 'height below 100 cm', values: { height: '99' }, error: 'Enter a height between 100 and 250 cm' },
    { title: 'height above 250 cm', values: { height: '251' }, error: 'Enter a height between 100 and 250 cm' },
    { title: 'current weight below 30 kg', values: { weight: '29.9' }, error: 'Enter a weight between 30 and 300 kg' },
    { title: 'target weight above 300 kg', values: { target: '301' }, error: 'Enter a weight between 30 and 300 kg' },
    { title: 'target not below current when losing', values: { weight: '70', target: '70' }, error: 'Target must be below your current weight to lose weight' },
    { title: 'target not above current when gaining', values: { weight: '70', target: '65' }, goal: 'Gain / build muscle', error: 'Target must be above your current weight to gain weight' },
  ];

  for (const testCase of invalidCases) {
    test(`rejects ${testCase.title}`, async ({ page, errors }) => {
      await go(page, '/profile');
      await fillProfile(page, { name: 'Tester', birthDate: '1990-01-01', height: '165', weight: '70', target: '62', ...testCase.values });
      if (testCase.goal) await segment(page, testCase.goal).click();
      await saveProfile(page);
      await expect(page.getByText(testCase.error)).toBeVisible();
      await expect(page).toHaveURL(/#\/profile$/);
      await expect(page.getByText('Fill in your height, weight and target')).toBeVisible();
      expect(await storedProfile(page)).toBeNull();
      expect(errors).toEqual([]);
    });
  }

  test('accepts boundary values (100 cm, 30 kg, 300 kg)', async ({ page, errors }) => {
    await go(page, '/profile');
    await segment(page, 'Gain / build muscle').click();
    await fillProfile(page, { name: 'Edge', birthDate: '1990-01-01', height: '100', weight: '30', target: '300' });
    await saveProfile(page);
    await expect(page).toHaveURL(/#\/dashboard$/);
    expect(await storedProfile(page)).toMatchObject({ heightCm: 100, startWeightKg: 30, targetWeightKg: 300, goal: 'gain' });
    expect(errors).toEqual([]);
  });

  // Regression test for a bug found in the v1.0.0 baseline (docs/test-reports/v1.0.0).
  test('rejects a birth date in the future', async ({ page, errors }) => {
    await go(page, '/profile');
    await fillProfile(page, { name: 'Tester', birthDate: dateKey(400), height: '165', weight: '70', target: '62' });
    await saveProfile(page);
    await expect(page).toHaveURL(/#\/profile$/, { timeout: 2000 });
    expect(await storedProfile(page)).toBeNull();
    expect(errors).toEqual([]);
  });

  test('maintain goal hides the weekly rate and saves rate 0', async ({ page, errors }) => {
    await go(page, '/profile');
    await segment(page, 'Maintain').click();
    await expect(field(page, /^Planned/)).toHaveCount(0);
    await fillProfile(page, { name: 'Keeper', height: '170', weight: '65', target: '65' });
    await saveProfile(page);
    await expect(page).toHaveURL(/#\/dashboard$/);
    expect(await storedProfile(page)).toMatchObject({ goal: 'maintain', weeklyRateKg: 0, targetWeightKg: 65 });
    expect(errors).toEqual([]);
  });

  test('edits an existing profile', async ({ page, errors }) => {
    await seedProfile(page, '/profile');
    await expect(page.getByRole('heading', { name: 'Profile & Goals' })).toBeVisible();
    await expect(field(page, /^Name/)).toHaveValue('Tester');
    await expect(field(page, /^Starting weight/)).toHaveValue('70');
    await fillProfile(page, { name: 'Renamed', target: '60' });
    await page.getByRole('checkbox', { name: /Halal only/ }).uncheck();
    await field(page, /^Diet(?! &)/).selectOption('vegetarian');
    await saveProfile(page);
    await expect(toast(page, 'Profile saved')).toBeVisible();
    await expect(page).toHaveURL(/#\/profile$/);
    expect(await storedProfile(page)).toMatchObject({ name: 'Renamed', targetWeightKg: 60, isHalal: false, dietPreference: 'vegetarian' });
    expect(errors).toEqual([]);
  });

  test('invalid edit keeps the stored profile unchanged', async ({ page, errors }) => {
    await seedProfile(page, '/profile');
    await fillProfile(page, { name: 'Changed', height: '' });
    await saveProfile(page);
    await expect(page.getByText('Enter a height between 100 and 250 cm')).toBeVisible();
    await expect(page.getByText('Complete the required fields').or(page.getByText('Fill in your height, weight and target')).first()).toBeVisible();
    expect(await storedProfile(page)).toMatchObject({ name: 'Tester', heightCm: 165 });
    expect(errors).toEqual([]);
  });

  test('training preferences: equipment preset and custom schedule', async ({ page, errors }) => {
    await seedProfile(page, '/profile');
    await page.getByRole('button', { name: 'Home basics' }).click();
    await expect(page.getByRole('checkbox', { name: 'Dumbbells' })).toBeChecked();
    await segment(page, 'Intermediate').click();
    await page.getByRole('button', { name: 'Customize' }).click();
    await field(page, /^Training days/).selectOption('5');
    await field(page, /^Time per session/).selectOption('30');
    await saveProfile(page);
    await expect(toast(page, 'Profile saved')).toBeVisible();
    let workout = (await storedProfile(page)).workout;
    expect(workout).toMatchObject({ level: 'intermediate', levelSince: dateKey(), isCustomSchedule: true, daysPerWeek: 5, minutesPerSession: 30, hasMat: true, hasFurniture: true });
    expect([...workout.equipment].sort()).toEqual(['dumbbell', 'jump_rope', 'resistance_band']);

    await page.getByRole('button', { name: 'Use the recommendation instead' }).click();
    await expect(field(page, /^Training days/)).toHaveCount(0);
    await page.getByRole('button', { name: 'Nothing at all (no mat)' }).click();
    await expect(page.getByRole('checkbox', { name: /Exercise mat/ })).not.toBeChecked();
    await saveProfile(page);
    await expect.poll(async () => (await storedProfile(page)).workout.isCustomSchedule).toBe(false);
    workout = (await storedProfile(page)).workout;
    expect(workout).toMatchObject({ equipment: [], hasMat: false, hasFurniture: false });
    expect(errors).toEqual([]);
  });

  test('saving changed preferences rebuilds an existing workout plan', async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await page.getByRole('button', { name: 'Generate my plan' }).click();
    await expect(page.getByRole('button', { name: 'Regenerate plan' })).toBeVisible();
    const before = (await readData(page)).workoutPlan;
    expect(before.preferences.equipment).toEqual([]);

    await go(page, '/profile');
    await page.getByRole('button', { name: 'Full gym' }).click();
    await saveProfile(page);
    await expect(toast(page, 'Profile saved')).toBeVisible();
    const after = (await readData(page)).workoutPlan;
    expect(after.preferences.equipment.length).toBeGreaterThan(5);
    expect(after.createdAt).not.toBe(before.createdAt);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------- Weight

test.describe('Weight', () => {
  const twoWeights = { weights: [
    { id: 'w1', date: dateKey(-2), weightKg: 70 },
    { id: 'w2', date: dateKey(-1), weightKg: 69 },
  ] };

  test('needs a profile first', async ({ page, errors }) => {
    await go(page, '/weight');
    await expect(page.getByText('Set up your profile first')).toBeVisible();
    await page.getByRole('button', { name: 'Set up profile' }).click();
    await expect(page.getByRole('heading', { name: 'Set up your profile' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('"Try with sample data" from the gate loads sample data', async ({ page, errors }) => {
    await go(page, '/weight');
    await page.getByRole('button', { name: 'Try with sample data' }).click();
    await expect(page.getByRole('heading', { name: 'Weight Log' })).toBeVisible();
    expect((await readData(page)).weights.length).toBeGreaterThan(10);
    expect(errors).toEqual([]);
  });

  test('logs a weigh-in with waist and note', async ({ page, errors }) => {
    await seedProfile(page, '/weight');
    await expect(page.getByText('No weigh-ins yet').first()).toBeVisible();
    await page.getByRole('button', { name: 'Log weight' }).click();
    const modal = dialog(page);
    await expect(modal.getByRole('heading', { name: 'Log weight' })).toBeVisible();
    await expect(modal.getByLabel(/^Date/)).toHaveValue(dateKey());
    await expect(modal.getByRole('button', { name: 'Save' })).toBeDisabled();
    await modal.getByLabel(/^Weight/).fill('69.4');
    await modal.getByLabel(/^Waist/).fill('80');
    await modal.getByLabel(/^Note/).fill('  after breakfast  ');
    await modal.getByRole('button', { name: 'Save' }).click();

    await expect(toast(page, 'Weight saved')).toBeVisible();
    await expect(modal).toHaveCount(0);
    await expect(page.getByRole('row').filter({ hasText: displayDate(dateKey()) })).toContainText('69.4 kg');
    await expect(page.getByText('No weigh-ins yet')).toHaveCount(0);
    const { weights } = await readData(page);
    expect(weights).toHaveLength(1);
    expect(weights[0]).toMatchObject({ date: dateKey(), weightKg: 69.4, waistCm: 80, note: 'after breakfast' });
    expect(errors).toEqual([]);
  });

  for (const [title, value] of [['below 30 kg', '29.9'], ['above 300 kg', '300.1'], ['empty', '']] as const) {
    test(`weight ${title} cannot be saved`, async ({ page, errors }) => {
      await seedProfile(page, '/weight');
      await page.getByRole('button', { name: 'Log weight' }).click();
      const modal = dialog(page);
      await modal.getByLabel(/^Weight/).fill(value);
      await expect(modal.getByRole('button', { name: 'Save' })).toBeDisabled();
      await modal.getByRole('button', { name: 'Cancel' }).click();
      await expect(modal).toHaveCount(0);
      expect((await readData(page))?.weights ?? []).toHaveLength(0);
      expect(errors).toEqual([]);
    });
  }

  test('empty date cannot be saved; cancel and × close without saving', async ({ page, errors }) => {
    await seedProfile(page, '/weight');
    await page.getByRole('button', { name: 'Log weight' }).click();
    const modal = dialog(page);
    await modal.getByLabel(/^Weight/).fill('70');
    await modal.getByLabel(/^Date/).fill('');
    await expect(modal.getByRole('button', { name: 'Save' })).toBeDisabled();
    await modal.getByRole('button', { name: 'Close' }).click();
    await expect(modal).toHaveCount(0);
    // Reopening resets the form.
    await page.getByRole('button', { name: 'Log weight' }).click();
    await expect(modal.getByLabel(/^Date/)).toHaveValue(dateKey());
    await expect(modal.getByLabel(/^Weight/)).toHaveValue('');
    await modal.getByRole('button', { name: 'Cancel' }).click();
    expect((await readData(page))?.weights ?? []).toHaveLength(0);
    expect(errors).toEqual([]);
  });

  // Regression test for a bug found in the v1.0.0 baseline (docs/test-reports/v1.0.0).
  test('rejects a weigh-in dated in the future', async ({ page, errors }) => {
    await seedProfile(page, '/weight');
    await page.getByRole('button', { name: 'Log weight' }).click();
    const modal = dialog(page);
    await modal.getByLabel(/^Weight/).fill('70');
    await modal.getByLabel(/^Date/).fill(dateKey(5));
    await expect(modal.getByRole('button', { name: 'Save' })).toBeDisabled({ timeout: 2000 });
    expect(errors).toEqual([]);
  });

  test('new weigh-in prefills the last weight and replaces an entry on the same date', async ({ page, errors }) => {
    await seedProfile(page, '/weight', twoWeights);
    await page.getByRole('button', { name: 'Log weight' }).click();
    const modal = dialog(page);
    await expect(modal.getByLabel(/^Weight/)).toHaveValue('69');
    await modal.getByLabel(/^Date/).fill(dateKey(-1));
    await expect(modal.getByText('An entry already exists for this date and will be replaced.')).toBeVisible();
    await modal.getByLabel(/^Weight/).fill('68.2');
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(modal).toHaveCount(0);
    const { weights } = await readData(page);
    expect(weights).toHaveLength(2);
    expect(weights.find((w: { id: string }) => w.id === 'w2')).toMatchObject({ date: dateKey(-1), weightKg: 68.2 });
    expect(errors).toEqual([]);
  });

  test('edits a weigh-in', async ({ page, errors }) => {
    await seedProfile(page, '/weight', twoWeights);
    // Rows are newest first: the first edit button is yesterday's 69 kg entry.
    await page.getByRole('button', { name: 'Edit weigh-in' }).first().click();
    const modal = dialog(page);
    await expect(modal.getByRole('heading', { name: 'Edit weigh-in' })).toBeVisible();
    await expect(modal.getByLabel(/^Weight/)).toHaveValue('69');
    await expect(modal.getByLabel(/^Date/)).toHaveValue(dateKey(-1));
    await modal.getByLabel(/^Weight/).fill('68.5');
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByRole('row').filter({ hasText: displayDate(dateKey(-1)) })).toContainText('68.5 kg');
    const { weights } = await readData(page);
    expect(weights).toHaveLength(2);
    expect(weights.find((w: { id: string }) => w.id === 'w2').weightKg).toBe(68.5);
    expect(weights.find((w: { id: string }) => w.id === 'w1').weightKg).toBe(70);
    expect(errors).toEqual([]);
  });

  test('editing a weigh-in onto another date merges the two', async ({ page, errors }) => {
    await seedProfile(page, '/weight', twoWeights);
    await page.getByRole('button', { name: 'Edit weigh-in' }).first().click();
    const modal = dialog(page);
    await modal.getByLabel(/^Date/).fill(dateKey(-2));
    await expect(modal.getByText('An entry already exists for this date and will be replaced.')).toBeVisible();
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(modal).toHaveCount(0);
    const { weights } = await readData(page);
    expect(weights).toHaveLength(1);
    expect(weights[0]).toMatchObject({ id: 'w2', date: dateKey(-2), weightKg: 69 });
    await expect(page.getByRole('button', { name: 'Edit weigh-in' })).toHaveCount(1);
    expect(errors).toEqual([]);
  });

  test('delete: cancel keeps the entry, confirm removes it', async ({ page, errors }) => {
    await seedProfile(page, '/weight', twoWeights);
    await page.getByRole('button', { name: 'Delete weigh-in' }).first().click();
    await expect(dialog(page).getByRole('heading', { name: 'Delete item?' })).toBeVisible();
    await expect(dialog(page)).toContainText(`Weigh-in on ${displayDate(dateKey(-1))}`);
    await confirmButton(page, 'Cancel').click();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Delete weigh-in' })).toHaveCount(2);
    expect((await readData(page)).weights).toHaveLength(2);

    await page.getByRole('button', { name: 'Delete weigh-in' }).first().click();
    await confirmButton(page, 'Delete').click();
    await expect(page.getByRole('button', { name: 'Delete weigh-in' })).toHaveCount(1);
    await expect.poll(async () => (await readData(page)).weights.map((w: { id: string }) => w.id)).toEqual(['w1']);

    await page.getByRole('button', { name: 'Delete weigh-in' }).click();
    await confirmButton(page, 'Delete').click();
    await expect(page.getByText('No weigh-ins yet').first()).toBeVisible();
    await expect.poll(async () => (await readData(page)).weights).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('stat tiles, range tabs and BMI link', async ({ page, errors }) => {
    await seedProfile(page, '/weight', twoWeights);
    await expect(page.getByText('69 kg').first()).toBeVisible(); // current
    await expect(page.getByText('-1 kg').first()).toBeVisible(); // since start (70 → 69)
    for (const tab of ['1M', '6M', 'All', '3M']) await page.getByRole('button', { name: tab, exact: true }).click();
    await page.getByRole('link', { name: 'BMI calculator' }).first().click();
    await expect(page.getByRole('heading', { name: 'BMI Calculator' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------- Workouts

test.describe('Workouts', () => {
  const generatePlan = async (page: Page) => {
    await page.getByRole('button', { name: 'Generate my plan' }).click();
    await expect(toast(page, 'New workout plan ready')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Regenerate plan' })).toBeVisible();
  };

  test('needs a profile first', async ({ page, errors }) => {
    await go(page, '/workouts');
    await expect(page.getByText('Set up your profile first')).toBeVisible();
    await page.locator('main').getByRole('link', { name: 'BMI calculator' }).click();
    await expect(page.getByRole('heading', { name: 'BMI Calculator' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('generates a weekly plan', async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await expect(page.getByText('No workout plan yet')).toBeVisible();
    await expect(page.getByText(/Starting stage:/)).toBeVisible();
    await generatePlan(page);
    for (const day of ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) {
      await expect(page.locator('main').getByText(day).first()).toBeVisible();
    }
    await expect(page.getByText('Today', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('Your progression')).toBeVisible();
    const plan = (await readData(page)).workoutPlan;
    expect(plan.days).toHaveLength(7);
    expect(plan.goal).toBe('lose');
    const trainingDays = plan.days.filter((d: { isRest: boolean }) => !d.isRest);
    expect(trainingDays.length).toBeGreaterThan(0);
    expect(trainingDays.every((d: { exercises: unknown[] }) => d.exercises.length > 0)).toBe(true);
    await expect(page.getByRole('button', { name: 'Log this workout' })).toHaveCount(trainingDays.length);
    expect(errors).toEqual([]);
  });

  test('regenerate: cancel keeps the plan, confirm replaces it', async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await generatePlan(page);
    const first = (await readData(page)).workoutPlan.createdAt;

    await page.getByRole('button', { name: 'Regenerate plan' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Generate a new plan?' })).toBeVisible();
    await confirmButton(page, 'Cancel').click();
    await expect(dialog(page)).toHaveCount(0);
    expect((await readData(page)).workoutPlan.createdAt).toBe(first);

    await page.getByRole('button', { name: 'Regenerate plan' }).click();
    await confirmButton(page, 'Generate').click();
    await expect(toast(page, 'New workout plan ready')).toBeVisible();
    await expect.poll(async () => (await readData(page)).workoutPlan.createdAt).not.toBe(first);
    expect(errors).toEqual([]);
  });

  test('outdated plan notice and "Update my plan"', async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await generatePlan(page);
    // Change the goal behind the plan's back (like an older plan after an import).
    const data = await readData(page);
    await seedData(page, { ...data, profile: { ...data.profile, goal: 'maintain', targetWeightKg: 70, weeklyRateKg: 0 } }, '/workouts');
    await expect(page.getByText('Your goal or training preferences changed since this plan was created.')).toBeVisible();
    await page.getByRole('button', { name: 'Update my plan' }).click();
    await expect(toast(page, 'Plan updated')).toBeVisible();
    await expect(page.getByText('Your goal or training preferences changed')).toHaveCount(0);
    expect((await readData(page)).workoutPlan.goal).toBe('maintain');
    expect(errors).toEqual([]);
  });

  test('switches tabs (and the tab is kept in the URL)', async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await page.getByRole('button', { name: 'Activity', exact: true }).click();
    await expect(page).toHaveURL(/tab=log/);
    await expect(page.getByText('No workouts logged yet')).toBeVisible();
    await page.getByRole('button', { name: 'Exercises', exact: true }).click();
    await expect(page).toHaveURL(/tab=library/);
    await expect(page.getByPlaceholder(/^Search \d+ exercises/)).toBeVisible();
    await page.reload();
    await expect(page.getByPlaceholder(/^Search \d+ exercises/)).toBeVisible();
    await page.getByRole('button', { name: 'Weekly plan', exact: true }).click();
    // The default tab is left out of the URL.
    await expect(page).toHaveURL(/#\/workouts$/);
    await expect(page.getByText('No workout plan yet')).toBeVisible();
    // Each tab switch is a history entry: Back returns to the previous tab.
    await page.goBack();
    await expect(page).toHaveURL(/tab=library/);
    await expect(page.getByPlaceholder(/^Search \d+ exercises/)).toBeVisible();
    await page.goBack();
    await expect(page).toHaveURL(/tab=log/);
    expect(errors).toEqual([]);
  });

  test('unknown tab in the URL falls back to the weekly plan', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=nonsense');
    await expect(page.getByText('No workout plan yet')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('opens exercise info from the plan', async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await generatePlan(page);
    const exerciseButton = page.locator('main li > button').first();
    const name = (await exerciseButton.locator('span.truncate').innerText()).trim();
    await exerciseButton.click();
    const modal = dialog(page);
    await expect(modal.getByRole('heading', { name })).toBeVisible();
    await expect(modal.locator('ol li').first()).toBeVisible(); // how-to steps
    await modal.getByRole('button', { name: 'Close' }).last().click();
    await expect(modal).toHaveCount(0);
    // The header × closes it too.
    await exerciseButton.click();
    await modal.getByRole('button', { name: 'Close' }).first().click();
    await expect(modal).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('logs a planned workout', async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await generatePlan(page);
    const plan = (await readData(page)).workoutPlan;
    await page.getByRole('button', { name: 'Log this workout' }).first().click();
    const modal = dialog(page);
    const title = (await modal.getByRole('heading').first().innerText()).replace(/^Log: /, '');
    const day = plan.days.find((d: { title: string }) => d.title === title);
    expect(day).toBeTruthy();
    await expect(modal.getByText('Exercises — adjust what you actually did')).toBeVisible();
    await segment(modal, 'Easy').click();
    await modal.getByRole('textbox', { name: 'Reps' }).first().fill('12');
    await modal.getByRole('button', { name: 'Save workout' }).click();
    await expect(toast(page, 'Workout logged — nice work!')).toBeVisible();
    await expect(modal).toHaveCount(0);

    const [entry] = (await readData(page)).workoutLog;
    expect(entry).toMatchObject({ date: dateKey(), name: title, effort: 'easy' });
    expect(entry.durationMin).toBeGreaterThan(0);
    expect(entry.kcalBurned).toBeGreaterThan(0);
    expect(entry.exercises).toHaveLength(day.exercises.length);
    expect(entry.exercises[0].reps).toBe('12');

    await page.getByRole('button', { name: 'Activity', exact: true }).click();
    await expect(page.getByText('Sessions this week')).toBeVisible();
    await expect(page.locator('main li').getByText(title, { exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('logs a free activity with override kcal, effort and note', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=log');
    await page.getByRole('button', { name: 'Log activity' }).click();
    const modal = dialog(page);
    await expect(modal.getByRole('heading', { name: 'Log activity' })).toBeVisible();
    await modal.getByLabel(/^Activity/).selectOption({ label: 'Running (8 km/h)' });
    await modal.getByLabel(/^Date/).fill(dateKey(-1));
    await modal.getByLabel(/^Duration/).fill('45');
    // 8.3 MET × 70 kg × 0.75 h ≈ 436 kcal estimate.
    await expect(modal.getByText(/Estimated 4\d\d kcal for 70 kg body weight/)).toBeVisible();
    await modal.getByLabel(/^Calories burned/).fill('300');
    await segment(modal, 'Too hard').click();
    await modal.getByLabel(/^Note/).fill('Park run');
    await modal.getByRole('button', { name: 'Save workout' }).click();
    await expect(modal).toHaveCount(0);

    await expect(page.getByText('Running (8 km/h)', { exact: true })).toBeVisible();
    await expect(page.getByText(`${displayDate(dateKey(-1))} · 45 min · 300 kcal · Too hard`)).toBeVisible();
    await expect(page.getByText('“Park run”')).toBeVisible();
    const [entry] = (await readData(page)).workoutLog;
    expect(entry).toMatchObject({ name: 'Running (8 km/h)', date: dateKey(-1), durationMin: 45, kcalBurned: 300, effort: 'hard', note: 'Park run', exercises: [] });
    expect(errors).toEqual([]);
  });

  test('uses the estimated kcal when no override is given', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=log');
    await page.getByRole('button', { name: 'Log activity' }).click();
    const modal = dialog(page);
    // Default: brisk walking 30 min → 4.3 × 70 × 0.5 ≈ 151 kcal.
    const hint = await modal.getByText(/Estimated \d+ kcal/).innerText();
    const estimate = Number(hint.match(/Estimated (\d+) kcal/)![1]);
    expect(estimate).toBeGreaterThan(140);
    expect(estimate).toBeLessThan(160);
    await modal.getByRole('button', { name: 'Save workout' }).click();
    await expect(modal).toHaveCount(0);
    expect((await readData(page)).workoutLog[0]).toMatchObject({ name: 'Walking, brisk (6 km/h)', durationMin: 30, kcalBurned: estimate, effort: 'ok' });
    // This week's tiles count it.
    await expect(page.getByText('Sessions this week').locator('xpath=../..')).toContainText('1');
    expect(errors).toEqual([]);
  });

  for (const [title, value] of [['empty', ''], ['zero', '0'], ['negative', '-10']] as const) {
    test(`duration ${title} cannot be saved`, async ({ page, errors }) => {
      await seedProfile(page, '/workouts?tab=log');
      await page.getByRole('button', { name: 'Log activity' }).click();
      const modal = dialog(page);
      await modal.getByLabel(/^Duration/).fill(value);
      await expect(modal.getByRole('button', { name: 'Save workout' })).toBeDisabled();
      await modal.getByRole('button', { name: 'Cancel' }).click();
      await expect(modal).toHaveCount(0);
      expect((await readData(page))?.workoutLog ?? []).toHaveLength(0);
      expect(errors).toEqual([]);
    });
  }

  test('empty date cannot be saved', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=log');
    await page.getByRole('button', { name: 'Log activity' }).click();
    const modal = dialog(page);
    await modal.getByLabel(/^Date/).fill('');
    await expect(modal.getByRole('button', { name: 'Save workout' })).toBeDisabled();
    await modal.getByRole('button', { name: 'Close' }).click();
    expect((await readData(page))?.workoutLog ?? []).toHaveLength(0);
    expect(errors).toEqual([]);
  });

  // Regression test for a bug found in the v1.0.0 baseline (docs/test-reports/v1.0.0).
  test('negative calories burned cannot be saved', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=log');
    await page.getByRole('button', { name: 'Log activity' }).click();
    const modal = dialog(page);
    await modal.getByLabel(/^Calories burned/).fill('-200');
    await expect(modal.getByRole('button', { name: 'Save workout' })).toBeDisabled({ timeout: 2000 });
    expect(errors).toEqual([]);
  });

  // Regression test for a bug found in the v1.0.0 baseline (docs/test-reports/v1.0.0).
  test('rejects a workout dated in the future', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=log');
    await page.getByRole('button', { name: 'Log activity' }).click();
    const modal = dialog(page);
    await modal.getByLabel(/^Date/).fill(dateKey(3));
    await expect(modal.getByRole('button', { name: 'Save workout' })).toBeDisabled({ timeout: 2000 });
    expect(errors).toEqual([]);
  });

  test('delete a workout: cancel keeps it, confirm removes it', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=log', {
      workoutLog: [{ id: 'k1', date: dateKey(), name: 'Swimming', durationMin: 40, kcalBurned: 280, exercises: [] }],
    });
    await expect(page.getByText('Swimming', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Delete workout' }).click();
    await expect(dialog(page)).toContainText(`Swimming on ${displayDate(dateKey())}`);
    await confirmButton(page, 'Cancel').click();
    await expect(page.getByText('Swimming', { exact: true })).toBeVisible();
    expect((await readData(page)).workoutLog).toHaveLength(1);

    await page.getByRole('button', { name: 'Delete workout' }).click();
    await confirmButton(page, 'Delete').click();
    await expect(page.getByText('No workouts logged yet')).toBeVisible();
    await expect.poll(async () => (await readData(page)).workoutLog).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('exercise library: search and filters', async ({ page, errors }) => {
    await seedProfile(page, '/workouts?tab=library');
    const search = page.getByPlaceholder(/^Search \d+ exercises/);
    await search.fill('squat');
    const cards = page.locator('main').getByText(/squat/i);
    await expect(cards.first()).toBeVisible();
    await search.fill('zzzz-no-such-move');
    await expect(page.getByText('No exercises match these filters')).toBeVisible();
    await search.fill('');
    const selects = page.locator('main select');
    await selects.nth(0).selectOption({ index: 1 });
    await selects.nth(1).selectOption('all');
    await expect(page.getByText('No exercises match these filters')).toHaveCount(0);
    await selects.nth(1).selectOption('nothing');
    await expect(page.getByText('Needs mat')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------- BMI

test.describe('BMI calculator', () => {
  const fillBody = async (page: Page, weight: string, height: string) => {
    await page.getByLabel(/^Weight/).fill(weight);
    await page.getByLabel(/^Height/).fill(height);
  };

  const adultCases = [
    { weight: '70', height: '175', bmi: '22.9', asia: 'Normal', who: 'Normal', range: 'Your weight is inside this range.' },
    { weight: '80', height: '170', bmi: '27.7', asia: 'Obese', who: 'Overweight (pre-obese)', range: /above the range/ },
    { weight: '45', height: '170', bmi: '15.6', asia: 'Underweight', who: 'Underweight', range: /below the range/ },
    { weight: '70', height: '170', bmi: '24.2', asia: 'Overweight', who: 'Normal', range: /above the range/ },
  ];

  for (const c of adultCases) {
    test(`adult ${c.weight} kg / ${c.height} cm → ${c.asia}`, async ({ page, errors }) => {
      await go(page, '/bmi');
      await expect(page.getByText('Enter weight and height to see the result.')).toBeVisible();
      await fillBody(page, c.weight, c.height);
      await expect(page.getByText(c.bmi, { exact: true })).toBeVisible();
      await expect(page.getByText(`${c.asia} (Asia-Pacific)`)).toBeVisible();
      await expect(page.getByText(`WHO international: ${c.who}`)).toBeVisible();
      await expect(page.getByText(c.range)).toBeVisible();
      // The calculator never writes user data.
      expect((await readData(page))?.weights ?? []).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('adult invalid weight / height shows errors and no result', async ({ page, errors }) => {
    await go(page, '/bmi');
    await fillBody(page, '1', '170');
    await expect(page.getByText('Check the weight.')).toBeVisible();
    await expect(page.getByText('Enter weight and height to see the result.')).toBeVisible();
    await fillBody(page, '70', '300');
    await expect(page.getByText('Check the weight.')).toHaveCount(0);
    await expect(page.getByText('Check the height.')).toBeVisible();
    await expect(page.getByText('Enter weight and height to see the result.')).toBeVisible();
    await fillBody(page, '-5', '0');
    await expect(page.getByText('Check the weight.')).toBeVisible();
    await expect(page.getByText('Check the height.')).toBeVisible();
    await fillBody(page, '', '');
    await expect(page.getByText('Check the weight.')).toHaveCount(0);
    await expect(page.getByText('Enter weight and height to see the result.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('prefills from the profile and last weigh-in', async ({ page, errors }) => {
    await seedProfile(page, '/bmi', { weights: [{ id: 'w1', date: dateKey(-1), weightKg: 68 }] });
    await expect(page.getByLabel(/^Weight/)).toHaveValue('68');
    await expect(page.getByLabel(/^Height/)).toHaveValue(String(PROFILE.heightCm));
    await expect(page.getByText('Prefilled from your profile and last weigh-in.')).toBeVisible();
    await expect(page.getByText('25', { exact: true }).first()).toBeVisible(); // 68 / 1.65² = 24.98
    await expect(page.getByText('Overweight (Asia-Pacific)')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('child mode: valid age gives BMI-for-age', async ({ page, errors }) => {
    await go(page, '/bmi');
    await page.getByRole('button', { name: 'Child (under 18)' }).click();
    await fillBody(page, '25', '128');
    await expect(page.getByText("Enter the child's age (0–17 years, 0–11 months).")).toBeVisible();
    await page.getByLabel(/^Age \(years\)/).fill('8');
    await expect(page.getByText('Result (BMI-for-age)')).toBeVisible();
    await expect(page.getByText('15.3', { exact: true })).toBeVisible(); // 25 / 1.28²
    await expect(page.getByText(/z-score [+-−]?\d/)).toBeVisible();
    await expect(page.getByText(/Normal BMI at this age:/)).toBeVisible();
    await segment(page, 'Boy').click();
    await expect(page.getByText('Result (BMI-for-age)')).toBeVisible();
    // Back to adult mode hides the child fields.
    await page.getByRole('button', { name: 'Adult (18+)' }).click();
    await expect(page.getByLabel(/^Age \(years\)/)).toHaveCount(0);
    await expect(page.getByText(/\(Asia-Pacific\)/)).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('child mode: baby at 0 months still gets a result', async ({ page, errors }) => {
    await go(page, '/bmi');
    await page.getByRole('button', { name: 'Child (under 18)' }).click();
    await page.getByLabel(/^Age \(years\)/).fill('0');
    await fillBody(page, '3.3', '50');
    await expect(page.getByText('Result (BMI-for-age)')).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const [title, years, months] of [
    ['18 years', '18', '0'],
    ['negative years', '-1', '0'],
    ['12 months', '5', '12'],
    ['negative months', '5', '-1'],
    ['empty years', '', '3'],
  ] as const) {
    test(`child mode rejects ${title}`, async ({ page, errors }) => {
      await go(page, '/bmi');
      await page.getByRole('button', { name: 'Child (under 18)' }).click();
      await fillBody(page, '20', '110');
      await page.getByLabel(/^Age \(years\)/).fill(years);
      await page.getByLabel(/^\+ months/).fill(months);
      await expect(page.getByText("Enter the child's age (0–17 years, 0–11 months).")).toBeVisible();
      await expect(page.getByText('Result (BMI-for-age)')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});

// ---------------------------------------------------------------- Settings

test.describe('Settings', () => {
  test('theme switch applies and persists after reload', async ({ page, errors }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await go(page, '/settings');
    const html = page.locator('html');
    await expect(html).not.toHaveClass(/dark/);

    await page.getByRole('button', { name: 'Dark', exact: true }).click();
    await expect(html).toHaveClass(/dark/);
    expect(await page.evaluate(() => localStorage.getItem('fitplan:theme'))).toBe('dark');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Data & Settings' })).toBeVisible();
    await expect(html).toHaveClass(/dark/);

    await page.getByRole('button', { name: 'Light', exact: true }).click();
    await expect(html).not.toHaveClass(/dark/);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Data & Settings' })).toBeVisible();
    await expect(html).not.toHaveClass(/dark/);
    expect(await page.evaluate(() => localStorage.getItem('fitplan:theme'))).toBe('light');
    // Theme is per device and never goes into the data backup.
    expect(JSON.stringify((await readData(page)) ?? {})).not.toContain('"theme"');
    expect(errors).toEqual([]);
  });

  test('system theme follows the OS setting', async ({ page, errors }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await go(page, '/settings');
    await page.getByRole('button', { name: 'System', exact: true }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.emulateMedia({ colorScheme: 'light' });
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    expect(errors).toEqual([]);
  });

  test('header theme button cycles light → dark → system', async ({ page, errors }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await go(page, '/settings');
    const toggle = () => visible(page.getByRole('button', { name: /^Theme: / }));
    await expect(toggle()).toHaveAccessibleName(/Theme: System/);
    await toggle().click();
    await expect(toggle()).toHaveAccessibleName(/Theme: Light/);
    await toggle().click();
    await expect(toggle()).toHaveAccessibleName(/Theme: Dark/);
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await toggle().click();
    await expect(toggle()).toHaveAccessibleName(/Theme: System/);
    await expect(page.locator('html')).not.toHaveClass(/dark/);
    expect(errors).toEqual([]);
  });

  test('loads sample data into an empty browser without asking', async ({ page, errors }) => {
    await go(page, '/settings');
    await expect(page.getByText('Not set')).toBeVisible();
    await page.getByRole('button', { name: 'Load sample data' }).click();
    await expect(toast(page, 'Sample data loaded')).toBeVisible();
    await expect(dialog(page)).toHaveCount(0);
    await expect(page.getByText('Rina', { exact: true })).toBeVisible();
    const data = await readData(page);
    expect(data.profile.name).toBe('Rina');
    expect(data.weights.length).toBeGreaterThan(10);
    expect(data.workoutPlan).not.toBeNull();
    expect(errors).toEqual([]);
  });

  test('loading sample data over existing data asks first (cancel keeps data)', async ({ page, errors }) => {
    await seedProfile(page, '/settings', { weights: [{ id: 'w1', date: dateKey(), weightKg: 70 }] });
    await expect(page.getByText('Tester', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Load sample data' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Replace with sample data?' })).toBeVisible();
    await confirmButton(page, 'Cancel').click();
    await expect(page.getByText('Tester', { exact: true })).toBeVisible();
    expect((await readData(page)).profile.name).toBe('Tester');

    await page.getByRole('button', { name: 'Load sample data' }).click();
    await confirmButton(page, 'Replace data').click();
    await expect(page.getByText('Rina', { exact: true })).toBeVisible();
    await expect.poll(async () => (await readData(page)).profile.name).toBe('Rina');
    expect(errors).toEqual([]);
  });

  test('delete all data: cancel keeps everything, confirm wipes it', async ({ page, errors }) => {
    await seedProfile(page, '/settings', {
      weights: [{ id: 'w1', date: dateKey(), weightKg: 70 }],
      workoutLog: [{ id: 'k1', date: dateKey(), name: 'Swimming', durationMin: 40, kcalBurned: 280, exercises: [] }],
    });
    await page.getByRole('button', { name: 'Delete all data' }).click();
    await expect(dialog(page).getByRole('heading', { name: 'Delete all data?' })).toBeVisible();
    await confirmButton(page, 'Cancel').click();
    await expect(page.getByText('Tester', { exact: true })).toBeVisible();
    expect((await readData(page)).weights).toHaveLength(1);

    await page.getByRole('button', { name: 'Delete all data' }).click();
    await confirmButton(page, 'Delete everything').click();
    await expect(toast(page, 'All data deleted')).toBeVisible();
    await expect(page.getByText('Not set')).toBeVisible();
    await expect.poll(async () => (await readData(page)).profile).toBeNull();
    const data = await readData(page);
    expect(data.weights).toEqual([]);
    expect(data.workoutLog).toEqual([]);
    await go(page, '/dashboard');
    await expect(page.getByRole('button', { name: 'Get started' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------- Dashboard

test.describe('Dashboard', () => {
  test('welcome screen: Get started opens the profile form', async ({ page, errors }) => {
    await go(page, '/dashboard');
    await page.getByRole('button', { name: 'Get started' }).click();
    await expect(page.getByRole('heading', { name: 'Set up your profile' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('welcome screen: explore with sample data shows the dashboard', async ({ page, errors }) => {
    await go(page, '/dashboard');
    await page.getByRole('button', { name: 'Explore with sample data' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText(', Rina');
    await expect(page.getByText('Today’s workout')).toBeVisible();
    expect((await readData(page)).profile.name).toBe('Rina');
    expect(errors).toEqual([]);
  });

  test('greets the user and shows weight and targets', async ({ page, errors }) => {
    await seedProfile(page, '/dashboard');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Good (morning|afternoon|evening|night), Tester$/);
    await expect(page.getByText('Target 62 kg')).toBeVisible();
    await expect(page.getByText('No menu for today.')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('logs today\'s weight from the dashboard; the button then hides', async ({ page, errors }) => {
    await seedProfile(page, '/dashboard');
    await page.getByRole('button', { name: 'Log weight' }).click();
    const modal = dialog(page);
    await expect(modal.getByLabel(/^Weight/)).toHaveValue('');
    await modal.getByRole('button', { name: 'Cancel' }).click();
    expect((await readData(page))?.weights ?? []).toHaveLength(0);

    await page.getByRole('button', { name: 'Log weight' }).click();
    await modal.getByLabel(/^Weight/).fill('69.5');
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(toast(page, 'Weight saved')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Log weight' })).toHaveCount(0);
    await expect(page.getByText('69.5 kg').first()).toBeVisible();
    expect((await readData(page)).weights[0]).toMatchObject({ date: dateKey(), weightKg: 69.5 });
    expect(errors).toEqual([]);
  });

  test('water: a reminder card, nothing is logged', async ({ page, errors }) => {
    await seedProfile(page, '/dashboard');
    await expect(page.getByText('Drink water')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Add a glass' })).toHaveCount(0);
    expect((await readData(page)).water).toBeUndefined();
    expect(errors).toEqual([]);
  });

  test('no workout plan: "Create a plan" opens Workouts', async ({ page, errors }) => {
    await seedProfile(page, '/dashboard');
    await page.getByRole('button', { name: 'Create a plan' }).click();
    await expect(page.getByRole('heading', { name: 'Workouts' })).toBeVisible();
    await expect(page.getByText('No workout plan yet')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("logs today's planned workout or rest-day activity", async ({ page, errors }) => {
    await seedProfile(page, '/workouts');
    await page.getByRole('button', { name: 'Generate my plan' }).click();
    await expect(page.getByRole('button', { name: 'Regenerate plan' })).toBeVisible();
    const plan = (await readData(page)).workoutPlan;
    const weekday = (new Date().getDay() + 6) % 7; // Monday = 0
    const todayPlan = plan.days[weekday];
    await go(page, '/dashboard');
    await expect(page.getByText('Today’s workout')).toBeVisible();

    if (todayPlan.isRest) {
      await expect(page.getByText(/^Rest day — recovery/)).toBeVisible();
      await page.getByRole('button', { name: 'Log an activity' }).click();
      await expect(dialog(page).getByRole('heading', { name: 'Log activity' })).toBeVisible();
    } else {
      // Exercise info from the dashboard list.
      const exerciseButton = page.locator('main li > button').first();
      const name = (await exerciseButton.locator('span.truncate').innerText()).trim();
      await exerciseButton.click();
      await expect(dialog(page).getByRole('heading', { name })).toBeVisible();
      await dialog(page).getByRole('button', { name: 'Close' }).last().click();
      await expect(dialog(page)).toHaveCount(0);
      await page.getByRole('button', { name: 'Log this workout' }).click();
      await expect(dialog(page).getByRole('heading', { name: `Log: ${todayPlan.title}` })).toBeVisible();
    }
    await dialog(page).getByRole('button', { name: 'Save workout' }).click();
    await expect(toast(page, 'Workout logged — nice work!')).toBeVisible();
    await expect(page.getByText('Done', { exact: true }).first()).toBeVisible();
    const log = (await readData(page)).workoutLog;
    expect(log).toHaveLength(1);
    expect(log[0].date).toBe(dateKey());
    expect(errors).toEqual([]);
  });

  test('Add food modal opens and closes without saving', async ({ page, errors }) => {
    await seedProfile(page, '/dashboard');
    await page.getByRole('button', { name: 'Add food' }).click();
    await expect(dialog(page)).toBeVisible();
    await dialog(page).getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog(page)).toHaveCount(0);
    expect((await readData(page))?.foodLog ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('dashboard links open the weight and diary pages', async ({ page, errors }) => {
    await seedProfile(page, '/dashboard');
    await page.getByRole('link', { name: 'Details →' }).click();
    await expect(page.getByRole('heading', { name: 'Weight Log' })).toBeVisible();
    await go(page, '/dashboard');
    await page.getByRole('link', { name: 'Open diary →' }).click();
    await expect(page).toHaveURL(/#\/diary/);
    expect(errors).toEqual([]);
  });
});
