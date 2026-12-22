import { expect, go, test } from './fixtures';
import {
  BANANA,
  EGG,
  OATMEAL,
  addDays,
  answerConfirm,
  card,
  dateTimeKey,
  dialog,
  formatDate,
  logEntry,
  seed,
  stored,
  toast,
  todayKey,
} from './helpers-food';
import type { Page } from '@playwright/test';

/** Open Food Facts mock: `fail` answers 503, otherwise one product. */
const mockOpenFoodFacts = async (page: Page, mode: 'fail' | 'ok') => {
  await page.route('**/world.openfoodfacts.org/**', (route) =>
    mode === 'fail'
      ? route.fulfill({ status: 503, headers: { 'access-control-allow-origin': '*' }, body: 'busy' })
      : route.fulfill({
          status: 200,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({
            products: [
              {
                code: '089686010947',
                product_name: 'Test Mie Goreng',
                brands: 'TestBrand',
                serving_size: '85 g',
                serving_quantity: 85,
                nutriments: { 'energy-kcal_100g': 400, proteins_100g: 10, carbohydrates_100g: 60, fat_100g: 15 },
              },
            ],
          }),
        }),
  );
};

// ---------------------------------------------------------------------------------------------------------------------
// Food Diary
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Food Diary', () => {
  test('asks for a profile first, and sample data unlocks it', async ({ page, errors }) => {
    await seed(page, { profile: null });
    await go(page, '/diary');
    await expect(page.getByText('Set up your profile first')).toBeVisible();
    await page.getByRole('button', { name: 'Try with sample data' }).click();
    await expect(page.getByRole('heading', { name: 'Food Diary', level: 1 })).toBeVisible();
    expect((await stored(page)).profile).not.toBeNull();
    expect(errors).toEqual([]);
  });

  test('adds a food from the picker to a meal', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/diary');
    const breakfast = card(page, 'Breakfast');
    await expect(breakfast.getByText('Nothing logged yet')).toBeVisible();
    await breakfast.getByRole('button', { name: 'Add', exact: true }).click();

    const modal = dialog(page, 'Add food · Today');
    await modal.getByPlaceholder(/Search food/).fill('oatmeal');
    await modal.getByRole('button', { name: /Oatmeal \(masak dengan air\)/ }).click();
    await expect(modal.getByText('1 serving = 40 g oat kering (40 g) · 150 kcal')).toBeVisible();
    await modal.getByRole('button', { name: 'Add to Breakfast' }).click();

    await expect(toast(page, 'Added to breakfast')).toBeVisible();
    await expect(modal).toBeHidden();
    await expect(breakfast.getByText(OATMEAL.name)).toBeVisible();
    await expect(breakfast.getByText('150 kcal')).toBeVisible();

    const data = await stored(page);
    expect(data.foodLog).toHaveLength(1);
    expect(data.foodLog[0]).toMatchObject({ foodId: 'oatmeal', meal: 'breakfast', date: todayKey(), servings: 1, kcal: 150 });
    expect(errors).toEqual([]);
  });

  test('changes servings with chips, number and weight; rejects empty, zero and negative amounts', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/diary');
    await card(page, 'Lunch').getByRole('button', { name: 'Add', exact: true }).click();
    const modal = dialog(page, 'Add food');
    await modal.getByPlaceholder(/Search food/).fill('oatmeal');
    await modal.getByRole('button', { name: /Oatmeal \(masak dengan air\)/ }).click();

    const servings = modal.getByLabel('Servings');
    const weight = modal.getByLabel('Or weight');
    const save = modal.getByRole('button', { name: 'Add to Lunch' });

    await modal.getByRole('button', { name: '2 ×', exact: true }).click();
    await expect(servings).toHaveValue('2');
    await expect(weight).toHaveValue('80');
    await expect(modal.getByText('300', { exact: true })).toBeVisible();

    await servings.fill('1.5');
    await expect(weight).toHaveValue('60');
    await expect(modal.getByText('225', { exact: true })).toBeVisible();

    await weight.fill('20');
    await expect(servings).toHaveValue('0.5');

    for (const bad of ['', '0', '-1']) {
      await servings.fill(bad);
      await expect(save).toBeDisabled();
    }

    // Switch meal inside the form, then save.
    await servings.fill('3');
    await modal.getByRole('button', { name: 'Dinner', exact: true }).click();
    await modal.getByRole('button', { name: 'Add to Dinner' }).click();
    await expect(card(page, 'Dinner').getByText('3 × 40 g oat kering')).toBeVisible();
    await expect(card(page, 'Lunch').getByText('Nothing logged yet')).toBeVisible();
    const data = await stored(page);
    expect(data.foodLog).toHaveLength(1);
    expect(data.foodLog[0]).toMatchObject({ meal: 'dinner', servings: 3, kcal: 450 });
    expect(errors).toEqual([]);
  });

  test('back returns to the picker and cancel adds nothing', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/diary');
    await card(page, 'Snack').getByRole('button', { name: 'Add', exact: true }).click();
    const modal = dialog(page, 'Add food');
    await modal.getByPlaceholder(/Search food/).fill('pisang ambon');
    await modal.getByRole('button', { name: /Pisang ambon/ }).first().click();
    await modal.getByRole('button', { name: 'Back' }).click();
    await expect(modal.getByPlaceholder(/Search food/)).toBeVisible();
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    await expect(card(page, 'Snack').getByText('Nothing logged yet')).toBeVisible();
    expect((await stored(page))?.foodLog ?? []).toHaveLength(0);

    // The × button also closes without saving.
    await card(page, 'Snack').getByRole('button', { name: 'Add', exact: true }).click();
    await expect(modal.getByPlaceholder(/Search food/)).toHaveValue('');
    await modal.getByRole('button', { name: 'Close' }).click();
    await expect(modal).toBeHidden();
    expect((await stored(page))?.foodLog ?? []).toHaveLength(0);
    expect(errors).toEqual([]);
  });

  test('no match offers creating a custom food, which validates and then gets logged', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/diary');
    await card(page, 'Breakfast').getByRole('button', { name: 'Add', exact: true }).click();
    const modal = dialog(page, 'Add food');
    await modal.getByPlaceholder(/Search food/).fill('zzgrandma soup');
    await expect(modal.getByText('No matching food')).toBeVisible();
    await modal.getByRole('button', { name: 'Create “zzgrandma soup”' }).click();

    const custom = dialog(page, 'Create custom food');
    await expect(custom.getByLabel('Food name')).toHaveValue('zzgrandma soup');
    await custom.getByRole('button', { name: 'Save food' }).click();
    await expect(custom.getByText('Required', { exact: true })).toBeVisible(); // calories missing
    await custom.getByLabel('Calories').fill('120');
    await custom.getByRole('button', { name: 'Save food' }).click();
    await expect(custom).toBeHidden();

    // Straight to the amount step with the new food.
    await expect(modal.getByText('zzgrandma soup', { exact: true })).toBeVisible();
    await modal.getByRole('button', { name: 'Add to Breakfast' }).click();
    await expect(card(page, 'Breakfast').getByText('zzgrandma soup')).toBeVisible();

    const data = await stored(page);
    expect(data.customFoods).toHaveLength(1);
    expect(data.customFoods[0]).toMatchObject({ name: 'zzgrandma soup', kcal: 120, source: 'custom' });
    expect(data.foodLog[0]).toMatchObject({ foodId: data.customFoods[0].id, kcal: 120 });
    expect(errors).toEqual([]);
  });

  test('favorites: star a food and filter by favorites', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/diary');
    await card(page, 'Breakfast').getByRole('button', { name: 'Add', exact: true }).click();
    const modal = dialog(page, 'Add food');
    const filter = modal.getByRole('combobox');
    await filter.selectOption({ label: '★ Favorites' });
    await expect(modal.getByText('No favorites yet')).toBeVisible();

    await filter.selectOption({ label: 'All foods' });
    await modal.getByPlaceholder(/Search food/).fill('oatmeal');
    await modal.getByRole('button', { name: 'Add to favorites' }).first().click();
    await expect(modal.getByRole('button', { name: 'Remove from favorites' })).toHaveCount(1);
    expect((await stored(page)).favoriteFoodIds).toEqual(['oatmeal']);

    await modal.getByPlaceholder(/Search food/).fill('');
    await filter.selectOption({ label: '★ Favorites' });
    await expect(modal.getByRole('button', { name: /Oatmeal \(masak/ })).toBeVisible();
    await expect(modal.getByRole('button', { name: /Pisang ambon/ })).toHaveCount(0);

    await modal.getByRole('button', { name: 'Remove from favorites' }).click();
    await expect(modal.getByText('No favorites yet')).toBeVisible();
    expect((await stored(page)).favoriteFoodIds).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('online search: a failure shows a friendly message; a result can be logged', async ({ page, errors }) => {
    await seed(page);
    await mockOpenFoodFacts(page, 'fail');
    await go(page, '/diary');
    await card(page, 'Lunch').getByRole('button', { name: 'Add', exact: true }).click();
    const modal = dialog(page, 'Add food');
    await modal.getByRole('button', { name: 'Search online' }).click();
    const search = modal.getByRole('button', { name: 'Search', exact: true });
    const input = modal.getByPlaceholder(/Product name or barcode/);
    await input.fill('m');
    await expect(search).toBeDisabled(); // too short
    await input.fill('mie goreng');
    await search.click();
    await expect(modal.getByText(/Open Food Facts is busy or unreachable/)).toBeVisible();

    await page.unrouteAll();
    await mockOpenFoodFacts(page, 'ok');
    await search.click();
    await expect(modal.getByText(/Open Food Facts is busy/)).toBeHidden();
    await modal.getByRole('button', { name: 'Select', exact: true }).click();
    await expect(modal.getByText('1 serving = 85 g (85 g) · 340 kcal')).toBeVisible();
    await modal.getByRole('button', { name: 'Add to Lunch' }).click();
    await expect(card(page, 'Lunch').getByText('Test Mie Goreng')).toBeVisible();

    const data = await stored(page);
    expect(data.customFoods).toEqual([expect.objectContaining({ id: 'off-089686010947', source: 'openfoodfacts' })]);
    expect(data.foodLog[0]).toMatchObject({ foodId: 'off-089686010947', kcal: 340 });
    expect(errors).toEqual([]);
  });

  test('edits an entry: servings and meal change, id stays; cancel keeps it', async ({ page, errors }) => {
    await seed(page, { foodLog: [logEntry('e1', todayKey(), 'breakfast', OATMEAL)] });
    await go(page, '/diary');
    const breakfast = card(page, 'Breakfast');

    await breakfast.getByRole('button', { name: 'Edit entry' }).click();
    const modal = dialog(page, 'Edit entry');
    await expect(modal.getByLabel('Servings')).toHaveValue('1');
    await expect(modal.getByRole('button', { name: 'Back' })).toHaveCount(0);
    await modal.getByLabel('Servings').fill('4');
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(breakfast.getByText('1 × 40 g oat kering')).toBeVisible();
    expect((await stored(page))?.foodLog?.[0]?.servings ?? 1).toBe(1);

    await breakfast.getByRole('button', { name: 'Edit entry' }).click();
    await modal.getByLabel('Servings').fill('');
    await expect(modal.getByRole('button', { name: 'Save changes' })).toBeDisabled();
    await modal.getByLabel('Servings').fill('2');
    await modal.getByRole('button', { name: 'Dinner', exact: true }).click();
    await modal.getByRole('button', { name: 'Save changes' }).click();
    await expect(toast(page, 'Entry updated')).toBeVisible();
    await expect(breakfast.getByText('Nothing logged yet')).toBeVisible();
    await expect(card(page, 'Dinner').getByText('2 × 40 g oat kering')).toBeVisible();
    await expect(card(page, 'Dinner').getByText('300 kcal')).toBeVisible();

    const data = await stored(page);
    expect(data.foodLog).toEqual([expect.objectContaining({ id: 'e1', meal: 'dinner', servings: 2, kcal: 300, date: todayKey() })]);
    expect(errors).toEqual([]);
  });

  test('deletes an entry only after confirming', async ({ page, errors }) => {
    await seed(page, { foodLog: [logEntry('e1', todayKey(), 'lunch', BANANA), logEntry('e2', todayKey(), 'lunch', EGG)] });
    await go(page, '/diary');
    const lunch = card(page, 'Lunch');
    await lunch.locator('li').filter({ hasText: BANANA.name }).getByRole('button', { name: 'Delete entry' }).click();
    await expect(dialog(page, 'Delete item?')).toContainText(BANANA.name);
    await answerConfirm(page, 'Delete item?', 'Cancel');
    await expect(lunch.getByText(BANANA.name)).toBeVisible();

    await lunch.locator('li').filter({ hasText: BANANA.name }).getByRole('button', { name: 'Delete entry' }).click();
    await answerConfirm(page, 'Delete item?', 'Delete');
    await expect(lunch.getByText(BANANA.name)).toHaveCount(0);
    await expect(lunch.getByText(EGG.name)).toBeVisible();
    expect((await stored(page)).foodLog.map((e: { id: string }) => e.id)).toEqual(['e2']);
    expect(errors).toEqual([]);
  });

  test('copies a meal from the previous day; an empty previous meal shows an error toast', async ({ page, errors }) => {
    const yesterday = addDays(todayKey(), -1);
    await seed(page, { foodLog: [logEntry('y1', yesterday, 'breakfast', OATMEAL), logEntry('y2', yesterday, 'breakfast', BANANA)] });
    await go(page, '/diary');

    await card(page, 'Lunch').getByRole('button', { name: 'Copy from previous day' }).click();
    await expect(toast(page, 'No lunch logged the day before')).toBeVisible();
    expect((await stored(page))?.foodLog ?? []).toHaveLength(2);

    const breakfast = card(page, 'Breakfast');
    await breakfast.getByRole('button', { name: 'Copy from previous day' }).click();
    await expect(toast(page, 'Copied 2 items from the previous day')).toBeVisible();
    await expect(breakfast.getByText(OATMEAL.name)).toBeVisible();
    await expect(breakfast.getByText(BANANA.name)).toBeVisible();
    // Once the meal has entries the copy button goes away (no double copies).
    await expect(breakfast.getByRole('button', { name: 'Copy from previous day' })).toHaveCount(0);

    const log = (await stored(page)).foodLog as { id: string; date: string }[];
    expect(log).toHaveLength(4);
    const copies = log.filter((e) => e.date === todayKey());
    expect(copies).toHaveLength(2);
    expect(copies.every((e) => !['y1', 'y2'].includes(e.id))).toBe(true);
    expect(errors).toEqual([]);
  });

  test('date navigation: previous / next / pick a date / back to today, and adding on a past day', async ({ page, errors }) => {
    const today = todayKey();
    const yesterday = addDays(today, -1);
    await seed(page, { foodLog: [logEntry('y1', yesterday, 'dinner', EGG)] });
    await go(page, '/diary');
    const header = page.locator('main').getByRole('button', { name: 'Previous day', exact: true });

    await expect(card(page, 'Dinner').getByText('Nothing logged yet')).toBeVisible();
    await header.click();
    await expect(page.getByText(formatDate(yesterday, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))).toBeVisible();
    await expect(card(page, 'Dinner').getByText(EGG.name)).toBeVisible();

    await page.getByRole('button', { name: 'Next day' }).click();
    await expect(card(page, 'Dinner').getByText('Nothing logged yet')).toBeVisible();
    await expect(page.locator('main').getByRole('button', { name: 'Today', exact: true })).toHaveCount(0);

    await page.getByLabel('Pick date').fill(yesterday);
    await expect(card(page, 'Dinner').getByText(EGG.name)).toBeVisible();
    await page.locator('main').getByRole('button', { name: 'Today', exact: true }).click();
    await expect(card(page, 'Dinner').getByText('Nothing logged yet')).toBeVisible();

    // Clearing the date input is ignored (stays on the current day).
    await page.getByLabel('Pick date').fill('');
    await expect(card(page, 'Dinner').getByText('Nothing logged yet')).toBeVisible();

    // Add on yesterday: the entry gets yesterday's date.
    await header.click();
    await card(page, 'Snack').getByRole('button', { name: 'Add', exact: true }).click();
    const modal = dialog(page, `Add food · ${formatDate(yesterday, { day: 'numeric', month: 'short' })}`);
    await modal.getByPlaceholder(/Search food/).fill('oatmeal');
    await modal.getByRole('button', { name: /Oatmeal \(masak/ }).click();
    await modal.getByRole('button', { name: 'Add to Snack' }).click();
    await expect(card(page, 'Snack').getByText(OATMEAL.name)).toBeVisible();
    const added = (await stored(page)).foodLog.find((e: { foodId: string }) => e.foodId === 'oatmeal');
    expect(added.date).toBe(yesterday);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Calorie Lookup
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Calorie Lookup', () => {
  /** Nutrition details: sidebar card on desktop, a sheet (dialog) on phones. */
  const details = (page: Page, isMobile: boolean) => (isMobile ? dialog(page, 'Nutrition details') : card(page, 'Nutrition details'));

  test('searches the built-in database and shows details with servings and burn time', async ({ page, errors, isMobile }) => {
    await seed(page);
    await go(page, '/lookup');
    await page.getByPlaceholder(/Search food/).fill('pisang ambon');
    await page.locator('main').getByRole('button', { name: /Pisang ambon/ }).first().click();

    const panel = details(page, isMobile);
    await expect(panel.getByText('1 serving = 1 buah sedang (118 g) · 105 kcal')).toBeVisible();
    await expect(panel.getByText('Time to burn it off')).toBeVisible();
    await expect(panel.getByText(/of your daily target of/)).toBeVisible();
    await panel.getByRole('button', { name: '2 ×', exact: true }).click();
    await expect(panel.getByText('210', { exact: true })).toBeVisible();

    await panel.getByLabel('Servings').fill('');
    await expect(panel.getByRole('button', { name: 'Add to food diary' })).toBeDisabled();
    await panel.getByLabel('Servings').fill('0');
    await expect(panel.getByRole('button', { name: 'Add to food diary' })).toBeDisabled();
    if (isMobile) {
      await panel.getByRole('button', { name: 'Close' }).first().click();
      await expect(panel).toBeHidden();
    }
    expect(errors).toEqual([]);
  });

  test('no result offers online search; category filter narrows the list', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/lookup');
    const main = page.locator('main');
    await page.getByPlaceholder(/Search food/).fill('qqxxzz');
    await expect(main.getByText('No matching food')).toBeVisible();
    await main.getByRole('button', { name: 'Search online instead' }).click();
    await expect(main.getByPlaceholder(/Product name or barcode/)).toBeVisible();

    await main.getByRole('button', { name: 'Database', exact: true }).click();
    await main.getByRole('combobox').selectOption('Fruits');
    await expect(main.getByRole('button', { name: /Pisang ambon/ }).first()).toBeVisible();
    await expect(main.getByRole('button', { name: /Nasi putih/ })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('adds a looked-up food to the diary with the chosen amount', async ({ page, errors, isMobile }) => {
    await seed(page);
    await go(page, '/lookup');
    await page.getByPlaceholder(/Search food/).fill('oatmeal');
    await page.locator('main').getByRole('button', { name: /Oatmeal \(masak/ }).click();
    const panel = details(page, isMobile);
    await panel.getByLabel('Servings').fill('2');
    await panel.getByRole('button', { name: 'Add to food diary' }).click();

    const modal = dialog(page, 'Add food · Today');
    await expect(modal.getByLabel('Servings')).toHaveValue('2');
    await expect(modal.getByRole('button', { name: 'Back' })).toHaveCount(0);
    await modal.locator('button', { hasText: /^Breakfast$/ }).click();
    await modal.getByRole('button', { name: 'Add to Breakfast' }).click();
    await expect(toast(page, 'Added to breakfast')).toBeVisible();
    expect((await stored(page)).foodLog).toEqual([expect.objectContaining({ foodId: 'oatmeal', servings: 2, meal: 'breakfast', date: todayKey() })]);
    expect(errors).toEqual([]);
  });

  test('without a profile there is no "Add to food diary" button', async ({ page, errors, isMobile }) => {
    await seed(page, { profile: null });
    await go(page, '/lookup');
    await page.getByPlaceholder(/Search food/).fill('oatmeal');
    await page.locator('main').getByRole('button', { name: /Oatmeal \(masak/ }).click();
    const panel = details(page, isMobile);
    await expect(panel.getByText('Time to burn it off')).toBeVisible();
    await expect(panel.getByText(/of your daily target/)).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Add to food diary' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('custom food: validation errors, cancel, then a valid save', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/lookup');
    await page.locator('main').getByRole('button', { name: 'Custom food' }).click();
    const modal = dialog(page, 'Create custom food');
    const save = modal.getByRole('button', { name: 'Save food' });

    // Errors only after the first save attempt.
    await expect(modal.getByText('Name is required')).toHaveCount(0);
    await save.click();
    await expect(modal.getByText('Name is required')).toBeVisible();
    await expect(modal.getByText('Required', { exact: true })).toHaveCount(1); // calories

    await modal.getByLabel('Food name').fill('   ');
    await modal.getByLabel('Serving weight').fill('0');
    await modal.getByLabel('Calories').fill('-5');
    await save.click();
    await expect(modal.getByText('Name is required')).toBeVisible();
    await expect(modal.getByText('Required', { exact: true })).toHaveCount(2); // weight + calories
    await expect(modal).toBeVisible();
    expect((await stored(page))?.customFoods ?? []).toHaveLength(0);

    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    expect((await stored(page))?.customFoods ?? []).toHaveLength(0);

    await page.locator('main').getByRole('button', { name: 'Custom food' }).click();
    await expect(modal.getByLabel('Food name')).toHaveValue(''); // fresh form, no errors yet
    await expect(modal.getByText('Name is required')).toHaveCount(0);

    // Calories suggested from macros (4/4/9 kcal per g).
    await modal.getByLabel('Protein').fill('10');
    await modal.getByLabel('Carbs').fill('20');
    await modal.getByLabel('Fat').fill('5');
    await modal.getByRole('button', { name: /Use \d+ kcal \(from macros\)/ }).click();
    await expect(modal.getByLabel('Calories')).toHaveValue('165');
    await modal.getByLabel('Carbs').fill('');
    await modal.getByLabel('Fat').fill('');
    await modal.getByLabel('Food name').fill('  Mom soup  ');
    await modal.getByLabel('Brand (optional)').fill('Home');
    await modal.getByLabel('Serving label').fill('1 bowl');
    await modal.getByLabel('Serving weight').fill('250');
    await modal.getByLabel('Calories').fill('180');
    await modal.getByLabel('Protein').fill('12');
    await modal.getByLabel('Poultry').check();
    await save.click();
    await expect(toast(page, 'Food added to My foods')).toBeVisible();
    await expect(page.getByRole('button', { name: 'My foods (1)' })).toBeVisible();

    const [food] = (await stored(page)).customFoods;
    expect(food).toMatchObject({ name: 'Mom soup', brand: 'Home', servingLabel: '1 bowl', servingGrams: 250, kcal: 180, protein: 12, carbs: 0, fat: 0, tags: ['poultry'], source: 'custom', category: 'My foods' });
    expect(food.id).toMatch(/^custom-/);
    expect(errors).toEqual([]);
  });

  // Regression test for a bug found in the v1.0.0 baseline (docs/test-reports/v1.0.0).
  test('custom food rejects negative macros', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/lookup');
    await page.locator('main').getByRole('button', { name: 'Custom food' }).click();
    const modal = dialog(page, 'Create custom food');
    await modal.getByLabel('Food name').fill('Negative food');
    await modal.getByLabel('Calories').fill('100');
    await modal.getByLabel('Protein').fill('-20');
    await modal.getByRole('button', { name: 'Save food' }).click();
    await expect(modal).toBeVisible({ timeout: 2000 });
    expect((await stored(page))?.customFoods ?? []).toHaveLength(0);
    expect(errors).toEqual([]);
  });

  test('edits a custom food from My foods', async ({ page, errors }) => {
    const food = { id: 'custom-1', name: 'Soto rumah', category: 'My foods', servingLabel: '1 mangkok', servingGrams: 300, kcal: 250, protein: 15, carbs: 20, fat: 10, tags: [], source: 'custom' };
    await seed(page, { customFoods: [food] });
    await go(page, '/lookup');
    await page.getByRole('button', { name: 'My foods (1)' }).click();
    await page.getByRole('button', { name: 'Edit food' }).click();
    const modal = dialog(page, 'Edit food');
    await expect(modal.getByLabel('Food name')).toHaveValue('Soto rumah');
    await expect(modal.getByLabel('Calories')).toHaveValue('250');

    await modal.getByLabel('Calories').fill('');
    await modal.getByRole('button', { name: 'Save food' }).click();
    await expect(modal.getByText('Required', { exact: true })).toBeVisible();
    await modal.getByLabel('Food name').fill('Soto ayam rumah');
    await modal.getByLabel('Calories').fill('275');
    await modal.getByRole('button', { name: 'Save food' }).click();
    await expect(toast(page, 'Food updated')).toBeVisible();
    await expect(page.locator('main').getByText('Soto ayam rumah').first()).toBeVisible();

    const data = await stored(page);
    expect(data.customFoods).toEqual([expect.objectContaining({ id: 'custom-1', name: 'Soto ayam rumah', kcal: 275, source: 'custom' })]);
    expect(errors).toEqual([]);
  });

  test('deletes a custom food only after confirming', async ({ page, errors }) => {
    const food = { id: 'custom-1', name: 'Soto rumah', category: 'My foods', servingLabel: '1 mangkok', servingGrams: 300, kcal: 250, protein: 15, carbs: 20, fat: 10, tags: [], source: 'custom' };
    await seed(page, { customFoods: [food] });
    await go(page, '/lookup');
    await page.getByRole('button', { name: 'My foods (1)' }).click();
    await page.getByRole('button', { name: 'Delete food' }).click();
    await answerConfirm(page, 'Delete item?', 'Cancel');
    await expect(page.locator('main').getByText('Soto rumah')).toBeVisible();
    expect((await stored(page)).customFoods).toHaveLength(1);

    await page.getByRole('button', { name: 'Delete food' }).click();
    await answerConfirm(page, 'Delete item?', 'Delete');
    await expect(page.getByText('No custom foods yet')).toBeVisible();
    await expect(page.getByRole('button', { name: 'My foods (0)' })).toBeVisible();
    expect((await stored(page)).customFoods).toEqual([]);

    // The empty state button opens the create form.
    await page.getByRole('button', { name: 'Create custom food' }).click();
    await expect(dialog(page, 'Create custom food')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('online tab: friendly error on failure, results can be viewed', async ({ page, errors, isMobile }) => {
    await seed(page);
    await mockOpenFoodFacts(page, 'fail');
    await go(page, '/lookup');
    const main = page.locator('main');
    await main.getByRole('button', { name: 'Online', exact: true }).click();
    await main.getByPlaceholder(/Product name or barcode/).fill('indomie');
    await main.getByRole('button', { name: 'Search', exact: true }).click();
    await expect(main.getByText(/Open Food Facts is busy or unreachable/)).toBeVisible();

    await page.unrouteAll();
    await mockOpenFoodFacts(page, 'ok');
    await main.getByPlaceholder(/Product name or barcode/).press('Enter');
    await main.getByRole('button', { name: 'View', exact: true }).click();
    await expect(details(page, isMobile).getByText('Test Mie Goreng', { exact: true })).toBeVisible();
    // Viewing does not save the product; only logging does.
    expect((await stored(page))?.customFoods ?? []).toHaveLength(0);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Meal Planner
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Meal Planner', () => {
  /** Generates a plan from the empty state. */
  const generate = async (page: Page) => {
    await go(page, '/meal-plan');
    await page.getByRole('button', { name: 'Generate 7-day plan' }).click();
    await expect(toast(page, 'New 7-day meal plan ready')).toBeVisible();
  };
  const dayButtons = (page: Page) => page.locator('main button:has(> span.text-lg)');

  test('asks for a profile first', async ({ page, errors }) => {
    await seed(page, { profile: null });
    await go(page, '/meal-plan');
    await expect(page.getByText('Set up your profile first')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Generate 7-day plan' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('generates a 7-day plan starting today', async ({ page, errors }) => {
    await seed(page);
    await go(page, '/meal-plan');
    await expect(page.getByText('No meal plan yet')).toBeVisible();
    await page.getByRole('button', { name: 'Generate 7-day plan' }).click();
    await expect(toast(page, 'New 7-day meal plan ready')).toBeVisible();
    await expect(dayButtons(page)).toHaveCount(7);
    await expect(dayButtons(page).first()).toContainText('Today');
    await expect(page.getByRole('button', { name: 'Swap for another meal' }).first()).toBeVisible();

    const plan = (await stored(page)).mealPlan;
    expect(plan.days).toHaveLength(7);
    expect(plan.days[0].date).toBe(todayKey());
    expect(plan.days[6].date).toBe(addDays(todayKey(), 6));
    expect(plan.days[0].meals.map((m: { meal: string }) => m.meal)).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
    expect(errors).toEqual([]);
  });

  test('"New plan" asks first: cancel keeps the plan, confirm replaces it', async ({ page, errors }) => {
    await seed(page);
    await generate(page);
    const before = (await stored(page)).mealPlan;

    await page.getByRole('button', { name: 'New plan' }).click();
    await answerConfirm(page, 'Generate a new meal plan?', 'Cancel');
    expect((await stored(page)).mealPlan).toEqual(before);

    await page.waitForTimeout(5); // createdAt is an ISO timestamp with ms
    await page.getByRole('button', { name: 'New plan' }).click();
    await answerConfirm(page, 'Generate a new meal plan?', 'Generate');
    await expect(toast(page, 'New 7-day meal plan ready').last()).toBeVisible();
    const after = (await stored(page)).mealPlan;
    expect(after.createdAt).not.toBe(before.createdAt);
    expect(after.days[0].date).toBe(todayKey());
    expect(errors).toEqual([]);
  });

  test('swaps one meal for another template', async ({ page, errors }) => {
    await seed(page);
    await generate(page);
    const before = (await stored(page)).mealPlan.days[0].meals;
    await page.getByRole('button', { name: 'Swap for another meal' }).first().click();
    await expect
      .poll(async () => (await stored(page)).mealPlan.days[0].meals[0].templateId)
      .not.toBe(before[0].templateId);
    const after = (await stored(page)).mealPlan.days[0].meals;
    // Only that meal changed.
    expect(after.slice(1)).toEqual(before.slice(1));
    expect(after[0].meal).toBe('breakfast');
    await expect(page.locator('main h2').filter({ hasText: after[0].title }).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('logs one meal, then the whole day, to the diary', async ({ page, errors }) => {
    await seed(page);
    await generate(page);
    const plan = (await stored(page)).mealPlan;
    const breakfast = plan.days[0].meals[0];

    await page.getByRole('button', { name: 'Log to diary' }).first().click();
    await expect(toast(page, `Logged ${breakfast.items.length} item`)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Already in diary — log again' })).toHaveCount(1);
    let log = (await stored(page)).foodLog as { date: string; meal: string; foodId: string; servings: number }[];
    expect(log).toHaveLength(breakfast.items.length);
    expect(log.every((e) => e.date === todayKey() && e.meal === 'breakfast')).toBe(true);
    expect(log.map((e) => e.foodId)).toEqual(breakfast.items.map((i: { foodId: string }) => i.foodId));

    // Second day, whole day.
    await dayButtons(page).nth(1).click();
    await expect(
      page.getByRole('heading', { name: `Day total · ${formatDate(addDays(todayKey(), 1), { weekday: 'long', day: 'numeric', month: 'short' })}` }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Log whole day to diary' }).click();
    const day2Items = plan.days[1].meals.flatMap((m: { items: unknown[] }) => m.items).length;
    await expect(toast(page, `Logged ${day2Items} items`)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Already in diary — log again' })).toHaveCount(4);
    log = (await stored(page)).foodLog;
    expect(log.filter((e) => e.date === addDays(todayKey(), 1))).toHaveLength(day2Items);

    // The diary shows the logged breakfast.
    await go(page, '/diary');
    await expect(card(page, 'Breakfast').locator('li')).toHaveCount(breakfast.items.length);
    expect(errors).toEqual([]);
  });

  test('shopping list: items by category, tick off items, switch back', async ({ page, errors }) => {
    await seed(page);
    await generate(page);
    await page.getByRole('button', { name: 'Shopping list' }).click();
    const list = card(page, 'Shopping list');
    await expect(list.getByText('For 7 days · amounts are cooked/edible weight')).toBeVisible();
    const boxes = list.getByRole('checkbox');
    expect(await boxes.count()).toBeGreaterThan(3);
    await boxes.first().check();
    await expect(boxes.first()).toBeChecked();
    await expect(list.locator('span.line-through')).toHaveCount(1);
    await boxes.first().uncheck();
    await expect(list.locator('span.line-through')).toHaveCount(0);
    await expect(list.getByRole('button', { name: 'Print' })).toBeVisible();

    await page.getByRole('button', { name: 'Daily menu' }).click();
    await expect(page.getByRole('button', { name: 'Log whole day to diary' })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('warns when the plan no longer matches the calorie target', async ({ page, errors }) => {
    await seed(page);
    await generate(page);
    await page.evaluate(() => {
      const data = JSON.parse(localStorage.getItem('fitplan:data')!);
      data.mealPlan.targetKcal += 400;
      localStorage.setItem('fitplan:data', JSON.stringify(data));
    });
    await page.reload();
    await expect(page.getByText(/This plan was made for .* but your target is now/)).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Medicine guide
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Medicine guide', () => {
  const PARACETAMOL = 'Paracetamol (acetaminophen)';
  const count = (page: Page) => page.locator('main').getByText(/^\d+ (medicine|symptom|guide)s?$/);
  const countValue = async (page: Page) => Number((await count(page).textContent())!.split(' ')[0]);
  const search = (page: Page) => page.getByLabel('Search medicines and guides');

  test('searches by name and by Indonesian symptom words; no match shows an empty state; clear resets', async ({ page, errors }) => {
    await go(page, '/medicine');
    const total = await countValue(page);
    expect(total).toBeGreaterThan(10);

    await search(page).fill('paracetamol');
    await expect(page.getByRole('heading', { name: PARACETAMOL })).toBeVisible();
    expect(await countValue(page)).toBeLessThan(total);

    await search(page).fill('panadol'); // brand
    await expect(page.getByRole('heading', { name: PARACETAMOL })).toBeVisible();

    await search(page).fill('batuk berdahak');
    await expect(count(page)).not.toHaveText('0 medicines');

    await search(page).fill('zzqqxx');
    await expect(page.getByText('No medicines match')).toBeVisible();
    await expect(count(page)).toHaveText('0 medicines');

    await page.getByRole('button', { name: 'Clear search & filters' }).click();
    await expect(search(page)).toHaveValue('');
    await expect(count(page)).toHaveText(`${total} medicines`);
    await expect(page.getByRole('button', { name: 'Clear search & filters' })).toHaveCount(0);
    // Static guide: searching stores no user data.
    const data = await stored(page);
    expect(data?.foodLog ?? []).toEqual([]);
    expect(data?.profile ?? null).toBeNull();
    expect(errors).toEqual([]);
  });

  test('symptom chips filter and toggle', async ({ page, errors }) => {
    await go(page, '/medicine');
    const total = await countValue(page);
    const main = page.locator('main');
    await main.getByRole('button', { name: 'Fever', exact: true }).click();
    await expect(count(page)).not.toHaveText(`${total} medicines`);
    const feverCount = await countValue(page);
    expect(feverCount).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { name: PARACETAMOL })).toBeVisible();
    const forLines = await main.locator('p').filter({ hasText: /^For: / }).allTextContents();
    expect(forLines.length).toBe(feverCount);
    expect(forLines.every((line) => line.includes('Fever'))).toBe(true);

    // Tapping the active chip again clears it.
    await main.getByRole('button', { name: 'Fever', exact: true }).click();
    await expect(count(page)).toHaveText(`${total} medicines`);

    await main.getByRole('button', { name: 'Burn', exact: true }).click();
    await expect(page.getByRole('heading', { name: PARACETAMOL })).toHaveCount(0);
    await main.getByRole('button', { name: 'All symptoms' }).click();
    await expect(count(page)).toHaveText(`${total} medicines`);
    expect(errors).toEqual([]);
  });

  test('filter panel: group, impossible combination, clear', async ({ page, errors }) => {
    await go(page, '/medicine');
    const total = await countValue(page);
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    await page.getByLabel('Group').selectOption({ label: 'Pain & fever' });
    await expect(page.getByRole('button', { name: 'Filters (1)' })).toBeVisible();
    await expect(page.getByRole('heading', { name: PARACETAMOL })).toBeVisible();
    await expect(count(page)).not.toHaveText(`${total} medicines`);

    await page.getByLabel('Active ingredient').selectOption('Paracetamol');
    await expect(page.getByRole('button', { name: 'Filters (2)' })).toBeVisible();
    await page.getByLabel('Group').selectOption({ label: 'Wound care' }); // no wound-care medicine contains paracetamol
    await expect(page.getByText('No medicines match')).toBeVisible();

    await page.getByRole('button', { name: 'Clear search & filters' }).click();
    await expect(count(page)).toHaveText(`${total} medicines`);
    await expect(page.getByRole('button', { name: 'Filters', exact: true })).toBeVisible();
    await expect(page.getByLabel('Group')).toHaveValue('any');

    // Every other filter narrows the list too.
    for (const label of ['Form', 'When to take', 'Availability', 'Children', 'Pregnancy']) {
      await page.getByLabel(label).selectOption({ index: 1 });
      await expect(page.getByRole('button', { name: 'Filters (1)' })).toBeVisible();
      await expect(count(page)).not.toHaveText(`${total} medicines`);
      await page.getByLabel(label).selectOption('any');
      await expect(count(page)).toHaveText(`${total} medicines`);
    }

    // Toggle the panel closed.
    await page.getByRole('button', { name: 'Filters', exact: true }).click();
    await expect(page.getByLabel('Group')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('tabs switch lists, update the URL and have their own empty states', async ({ page, errors }) => {
    await go(page, '/medicine');
    const main = page.locator('main');
    await main.getByRole('button', { name: 'By symptom' }).click();
    await expect(page).toHaveURL(/tab=symptoms/);
    await expect(count(page)).toHaveText(/symptoms?$/);
    await expect(page.getByRole('heading', { name: 'Demam', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /^Filters/ })).toHaveCount(0);
    await search(page).fill('zzqqxx');
    await expect(page.getByText('No symptoms match')).toBeVisible();

    await main.getByRole('button', { name: 'Care guides' }).click();
    await expect(page).toHaveURL(/tab=guides/);
    await expect(page.getByText('No guides match')).toBeVisible(); // search is kept across tabs
    await page.getByRole('button', { name: 'Clear search & filters' }).click();
    await expect(count(page)).not.toHaveText('0 guides');

    await main.getByRole('button', { name: 'Medicines', exact: true }).click();
    await expect(page).toHaveURL(/#\/medicine$/); // the default tab is left out of the URL
    await expect(page.getByRole('heading', { name: PARACETAMOL })).toBeVisible();

    // Deep link and an unknown tab value.
    await go(page, '/medicine?tab=symptoms');
    await expect(page.getByRole('heading', { name: 'Demam', exact: true })).toBeVisible();
    await go(page, '/medicine?tab=bogus');
    await expect(page.getByRole('heading', { name: PARACETAMOL })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('opens the detail modal and follows a related medicine', async ({ page, errors }) => {
    await go(page, '/medicine');
    await search(page).fill('paracetamol');
    await page
      .locator('main section')
      .filter({ has: page.getByRole('heading', { name: PARACETAMOL }) })
      .getByRole('button', { name: /How to use, dose & interactions/ })
      .click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByRole('heading', { name: PARACETAMOL, level: 2 })).toBeVisible();
    for (const section of ['How it works', 'Dose', 'How long', 'See a doctor if', 'Related']) {
      await expect(modal.getByRole('heading', { name: section, exact: true })).toBeVisible();
    }
    await expect(modal.getByText('Adult', { exact: true })).toBeVisible();
    await expect(modal.getByText('Child', { exact: true })).toBeVisible();

    await modal.getByRole('button', { name: 'Ibuprofen', exact: true }).click();
    await expect(modal.getByRole('heading', { name: 'Ibuprofen', level: 2 })).toBeVisible();
    await modal.getByRole('contentinfo').getByRole('button', { name: 'Close' }).click();
    await expect(modal).toHaveCount(0);

    // The × also closes it.
    await page.getByRole('button', { name: /How to use, dose & interactions/ }).first().click();
    await modal.getByRole('banner').getByRole('button', { name: 'Close' }).click();
    await expect(modal).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('symptom guides and care guides link to medicine details', async ({ page, errors }) => {
    await go(page, '/medicine?tab=symptoms');
    const main = page.locator('main');
    await main.getByRole('button', { name: 'Fever', exact: true }).click();
    const fever = card(page, 'Demam');
    await expect(fever.getByText('Look for these ingredients')).toBeVisible();
    // Symptom chip filters the symptom guides too.
    await expect(card(page, 'Batuk berdahak')).toHaveCount(0);

    await fever.getByRole('button', { name: PARACETAMOL }).click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByRole('heading', { name: PARACETAMOL, level: 2 })).toBeVisible();
    await modal.getByRole('contentinfo').getByRole('button', { name: 'Close' }).click();
    await expect(modal).toHaveCount(0);

    await main.getByRole('button', { name: 'Care guides' }).click();
    const guideWithChips = main.locator('section').filter({ has: page.locator('button.rounded-full') }).first();
    const chip = guideWithChips.locator('button.rounded-full').first();
    const name = (await chip.textContent())!.trim();
    await chip.click();
    await expect(modal.getByRole('heading', { name, level: 2, exact: true })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Fasting
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Fasting', () => {
  const session = (id: string, startHoursAgo: number, endHoursAgo?: number) => {
    const startAt = dateTimeKey(startHoursAgo);
    return { id, date: startAt.slice(0, 10), startAt, endAt: endHoursAgo === undefined ? undefined : dateTimeKey(endHoursAgo), targetHours: 16 };
  };
  const history = (page: Page) => card(page, 'History');

  test('picks a target and starts a fast; ending it in the first minute drops it', async ({ page, errors }) => {
    await go(page, '/fasting');
    await expect(page.getByText(/^No fasts logged yet/)).toBeVisible();
    await expect(page.getByText('No finished fasts yet')).toBeVisible();

    await page.getByRole('button', { name: '18:6', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Start 18:6 fast now' })).toBeVisible();
    expect((await stored(page)).fasting.targetHours).toBe(18);

    await page.getByRole('button', { name: 'OMAD 23:1', exact: true }).click();
    await expect(page.getByText(/not advised long term/)).toBeVisible();
    await page.getByRole('button', { name: '16:8', exact: true }).click();
    await expect(page.getByText(/not advised long term/)).toHaveCount(0);

    await page.getByRole('button', { name: 'Start 16:8 fast now' }).click();
    await expect(page.getByRole('heading', { name: 'Fasting now' })).toBeVisible();
    await expect(page.getByText(/to go$/)).toBeVisible();
    let sessions = (await stored(page)).fasting.sessions;
    expect(sessions).toHaveLength(1);
    expect(sessions[0].endAt).toBeUndefined();
    expect(sessions[0].targetHours).toBe(16);

    await page.getByRole('button', { name: 'End fast now' }).click();
    await expect(page.getByRole('heading', { name: 'Eating window' })).toBeVisible();
    sessions = (await stored(page)).fasting.sessions;
    expect(sessions).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('ends a running fast into the history', async ({ page, errors }) => {
    await seed(page, { profile: null, fasting: { targetHours: 16, sessions: [session('s1', 3)] } });
    await go(page, '/fasting');
    await expect(page.getByRole('heading', { name: 'Fasting now' })).toBeVisible();
    await expect(page.getByText(/^3 h 0\d m$/)).toBeVisible();
    await expect(page.getByText(/^1[23] h \d\d m to go$/)).toBeVisible();
    await page.getByRole('button', { name: 'End fast now' }).click();
    await expect(page.getByRole('heading', { name: 'Eating window' })).toBeVisible();
    await expect(history(page).getByText(/^3 h 0\d m$/)).toBeVisible();
    await expect(page.getByText(/^Last fast: 3 h/)).toBeVisible();
    const [saved] = (await stored(page)).fasting.sessions;
    expect(saved.id).toBe('s1');
    expect(saved.endAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(errors).toEqual([]);
  });

  test('edits the times of a running fast', async ({ page, errors }) => {
    await seed(page, { profile: null, fasting: { targetHours: 16, sessions: [session('s1', 2)] } });
    await go(page, '/fasting');
    await page.getByRole('button', { name: 'Edit times' }).click();
    const modal = dialog(page, 'Edit fast');
    await expect(modal.getByText('Leave empty while the fast is still running.')).toBeVisible();
    const newStart = dateTimeKey(5);
    await modal.getByLabel('Fast started (last bite)').fill(newStart);
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(toast(page, 'Fast saved')).toBeVisible();
    await expect(page.getByText(/^5 h 0\d m$/)).toBeVisible();
    const [saved] = (await stored(page)).fasting.sessions;
    expect(saved).toMatchObject({ id: 's1', startAt: newStart });
    expect(saved.endAt).toBeUndefined();
    expect(errors).toEqual([]);
  });

  test('logs a past fast; cancel saves nothing', async ({ page, errors }) => {
    await go(page, '/fasting');
    await page.getByRole('button', { name: 'Log a past fast' }).click();
    const modal = dialog(page, 'Use this when you forgot');
    await modal.getByLabel('Fast started (last bite)').fill(dateTimeKey(20));
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    expect((await stored(page))?.fasting?.sessions ?? []).toEqual([]);

    await page.getByRole('button', { name: 'Log a past fast' }).click();
    await expect(modal.getByLabel('Fast started (last bite)')).toHaveValue(''); // reset
    const start = dateTimeKey(20);
    const end = dateTimeKey(4);
    await modal.getByLabel('Fast started (last bite)').fill(start);
    await modal.getByLabel('Fast ended (first meal)').fill(end);
    await expect(modal.getByText('Length: 16 h 00 m')).toBeVisible();
    await modal.getByLabel('Target').selectOption('14');
    await modal.getByLabel('Very hungry or overate when breaking the fast').check();
    await modal.getByLabel('Note (optional)').fill('  headache  ');
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(toast(page, 'Fast saved')).toBeVisible();
    await expect(history(page).getByText('16 h 00 m')).toBeVisible();

    const [saved] = (await stored(page)).fasting.sessions;
    expect(saved).toMatchObject({ startAt: start, endAt: end, targetHours: 14, isBinge: true, note: 'headache', date: start.slice(0, 10) });
    // 7-day summary picks it up.
    await expect(page.getByText('1 on target')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('rejects invalid times in the fast form', async ({ page, errors }) => {
    await seed(page, { profile: null, fasting: { targetHours: 16, sessions: [session('run', 1)] } });
    await go(page, '/fasting');
    await page.getByRole('button', { name: 'Log a past fast' }).click();
    const modal = dialog(page, 'Use this when you forgot');
    const start = modal.getByLabel('Fast started (last bite)');
    const end = modal.getByLabel('Fast ended (first meal)');
    const save = modal.getByRole('button', { name: 'Save', exact: true });

    await expect(save).toBeDisabled(); // no start yet

    await start.fill(dateTimeKey(-2));
    await expect(modal.getByText('The start cannot be in the future.')).toBeVisible();
    await expect(save).toBeDisabled();

    // One value reused for start and "same minute" end, so a minute ticking over mid-test cannot change the case.
    const tenMinutesAgo = dateTimeKey(10);
    await start.fill(tenMinutesAgo);
    await end.fill(dateTimeKey(-3));
    await expect(modal.getByText('The end cannot be in the future.')).toBeVisible();
    await expect(save).toBeDisabled();

    await end.fill(dateTimeKey(12));
    await expect(modal.getByText('The end must be after the start.')).toBeVisible();
    await expect(save).toBeDisabled();

    await end.fill(tenMinutesAgo); // same minute
    await expect(modal.getByText('The end must be after the start.')).toBeVisible();

    await start.fill(dateTimeKey(100));
    await end.fill(dateTimeKey(2));
    await expect(modal.getByText('A fast can be at most 72 hours.')).toBeVisible();
    await expect(save).toBeDisabled();

    // Leaving the end empty would start a second running fast.
    await start.fill(dateTimeKey(10));
    await end.fill('');
    await expect(modal.getByText(/^Another fast is still running/)).toBeVisible();
    await expect(save).toBeDisabled();

    await end.fill(dateTimeKey(2));
    await expect(save).toBeEnabled();
    await modal.getByRole('button', { name: 'Cancel' }).click();
    const sessions = (await stored(page))?.fasting?.sessions ?? [{ id: 'run' }];
    expect(sessions.map((s: { id: string }) => s.id)).toEqual(['run']);
    expect(errors).toEqual([]);
  });

  test('edits a finished fast from the history', async ({ page, errors }) => {
    await seed(page, { profile: null, fasting: { targetHours: 16, sessions: [session('done', 30, 14)] } });
    await go(page, '/fasting');
    await history(page).getByRole('button', { name: 'Edit fast' }).click();
    const modal = dialog(page, 'Edit fast');
    await expect(modal.getByText('Length: 16 h 00 m')).toBeVisible();
    const newEnd = dateTimeKey(12);
    await modal.getByLabel('Fast ended (first meal)').fill(newEnd);
    await modal.getByLabel('Note (optional)').fill('felt fine');
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(history(page).getByText('18 h 00 m')).toBeVisible();
    const sessions = (await stored(page)).fasting.sessions;
    expect(sessions).toEqual([expect.objectContaining({ id: 'done', endAt: newEnd, note: 'felt fine' })]);
    expect(errors).toEqual([]);
  });

  test('deletes a fast only after confirming', async ({ page, errors }) => {
    await seed(page, { profile: null, fasting: { targetHours: 16, sessions: [session('done', 30, 14)] } });
    await go(page, '/fasting');
    await history(page).getByRole('button', { name: 'Delete fast' }).click();
    await answerConfirm(page, 'Delete item?', 'Cancel');
    await expect(history(page).getByText('16 h 00 m')).toBeVisible();
    expect((await stored(page))?.fasting?.sessions ?? [{}]).toHaveLength(1);

    await history(page).getByRole('button', { name: 'Delete fast' }).click();
    await answerConfirm(page, 'Delete item?', 'Delete');
    await expect(page.getByText('No finished fasts yet')).toBeVisible();
    expect((await stored(page)).fasting.sessions).toEqual([]);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Cycle
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Cycle', () => {
  const today = todayKey();
  const historyCard = (page: Page) => card(page, 'History');
  const periodModal = (page: Page) => dialog(page, 'Day 1 is the first day');

  test('logs a period with first and last day', async ({ page, errors }) => {
    await go(page, '/cycle');
    await expect(page.getByText('No periods logged yet')).toBeVisible();
    await page.getByRole('button', { name: 'Log period' }).first().click();
    const modal = periodModal(page);
    await expect(modal.getByLabel(/^First day/)).toHaveValue(today);
    await modal.getByLabel(/^First day/).fill(addDays(today, -5));
    await modal.getByLabel('Last day (optional)').fill(addDays(today, -1));
    await expect(modal.getByText('5 days', { exact: true })).toBeVisible();
    await modal.getByLabel('Note (optional)').fill(' cramps ');
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(toast(page, 'Period saved')).toBeVisible();

    await expect(historyCard(page).getByText(formatDate(addDays(today, -5)))).toBeVisible();
    await expect(historyCard(page).getByText('5 d', { exact: true })).toBeVisible();
    await expect(page.getByText(`Since ${formatDate(addDays(today, -5))}`)).toBeVisible();
    expect((await stored(page)).periods).toEqual([
      expect.objectContaining({ date: addDays(today, -5), endDate: addDays(today, -1), note: 'cramps' }),
    ]);
    expect(errors).toEqual([]);
  });

  test('rejects invalid dates; cancel saves nothing', async ({ page, errors }) => {
    await go(page, '/cycle');
    await page.getByRole('button', { name: 'Log period' }).first().click();
    const modal = periodModal(page);
    const first = modal.getByLabel(/^First day/);
    const last = modal.getByLabel('Last day (optional)');
    const save = modal.getByRole('button', { name: 'Save', exact: true });

    await first.fill(addDays(today, -3));
    await last.fill(addDays(today, -6));
    await expect(modal.getByText('The last day must be on or after the first day.')).toBeVisible();
    await expect(save).toBeDisabled();

    await last.fill(addDays(today, 2));
    await expect(modal.getByText('The last day cannot be in the future.')).toBeVisible();
    await expect(save).toBeDisabled();

    await last.fill('');
    await first.fill(addDays(today, 1));
    await expect(modal.getByText('The first day cannot be in the future.')).toBeVisible();
    await expect(save).toBeDisabled();

    await first.fill('');
    await expect(save).toBeDisabled();

    // A one-day period is valid.
    await first.fill(addDays(today, -3));
    await last.fill(addDays(today, -3));
    await expect(save).toBeEnabled();

    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    expect((await stored(page))?.periods ?? []).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('edits a period and keeps its id; cancel keeps the old values', async ({ page, errors }) => {
    await seed(page, { profile: null, periods: [{ id: 'p1', date: addDays(today, -10), endDate: addDays(today, -6) }] });
    await go(page, '/cycle');
    await historyCard(page).getByRole('button', { name: 'Edit period' }).click();
    const modal = dialog(page, 'Edit period');
    await expect(modal.getByLabel(/^First day/)).toHaveValue(addDays(today, -10));
    await modal.getByLabel('Last day (optional)').fill(addDays(today, -4));
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(historyCard(page).getByText('5 d', { exact: true })).toBeVisible();

    await historyCard(page).getByRole('button', { name: 'Edit period' }).click();
    await expect(modal.getByLabel('Last day (optional)')).toHaveValue(addDays(today, -6));
    await modal.getByLabel('Last day (optional)').fill(addDays(today, -11));
    await expect(modal.getByRole('button', { name: 'Save', exact: true })).toBeDisabled();
    await modal.getByLabel('Last day (optional)').fill(addDays(today, -4));
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(historyCard(page).getByText('7 d', { exact: true })).toBeVisible();
    expect((await stored(page)).periods).toEqual([expect.objectContaining({ id: 'p1', date: addDays(today, -10), endDate: addDays(today, -4) })]);
    expect(errors).toEqual([]);
  });

  test('logging the same first day again replaces the period', async ({ page, errors }) => {
    await seed(page, { profile: null, periods: [{ id: 'p1', date: addDays(today, -10) }] });
    await go(page, '/cycle');
    await page.getByRole('button', { name: 'Log period' }).first().click();
    const modal = periodModal(page);
    await modal.getByLabel(/^First day/).fill(addDays(today, -10));
    await expect(modal.getByText('A period already starts on this date and will be replaced.')).toBeVisible();
    await modal.getByLabel('Last day (optional)').fill(addDays(today, -7));
    await modal.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(toast(page, 'Period saved')).toBeVisible();
    expect((await stored(page)).periods).toEqual([expect.objectContaining({ id: 'p1', endDate: addDays(today, -7) })]);
    expect(errors).toEqual([]);
  });

  test('deletes a period only after confirming', async ({ page, errors }) => {
    await seed(page, { profile: null, periods: [{ id: 'p1', date: addDays(today, -10) }] });
    await go(page, '/cycle');
    await historyCard(page).getByRole('button', { name: 'Delete period' }).click();
    await expect(dialog(page, 'Delete item?')).toContainText(`Period starting ${formatDate(addDays(today, -10))}`);
    await answerConfirm(page, 'Delete item?', 'Cancel');
    expect((await stored(page))?.periods ?? [{}]).toHaveLength(1);
    await expect(historyCard(page).getByText(formatDate(addDays(today, -10)))).toBeVisible();

    await historyCard(page).getByRole('button', { name: 'Delete period' }).click();
    await answerConfirm(page, 'Delete item?', 'Delete');
    await expect(page.getByText('No periods logged yet')).toBeVisible();
    expect((await stored(page)).periods).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('"Period ended today" closes an ongoing period; stats use logged cycles', async ({ page, errors }) => {
    await seed(page, {
      profile: null,
      periods: [
        { id: 'p0', date: addDays(today, -30), endDate: addDays(today, -26) },
        { id: 'p1', date: addDays(today, -2) },
      ],
    });
    await go(page, '/cycle');
    await expect(page.getByText(/period ongoing/)).toBeVisible();
    await expect(page.getByText('28 d', { exact: true }).first()).toBeVisible(); // average cycle
    await page.getByRole('button', { name: 'Period ended today' }).click();
    await expect(toast(page, 'Period end saved')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Period ended today' })).toHaveCount(0);
    const periods = (await stored(page)).periods;
    expect(periods.find((p: { id: string }) => p.id === 'p1').endDate).toBe(today);
    expect(errors).toEqual([]);
  });

  test('calendar: logged days, opens edit / new forms, ignores future days, month navigation', async ({ page, errors }) => {
    const start = addDays(today, -3);
    await seed(page, { profile: null, periods: [{ id: 'p1', date: start, endDate: addDays(today, -1) }] });
    await go(page, '/cycle');
    const calendar = card(page, 'Calendar');
    const monthLabel = calendar.locator('button[title="Back to this month"]');
    const monthOf = (key: string) => formatDate(key, { month: 'long', year: 'numeric' });
    const showMonth = async (key: string) => {
      await monthLabel.click();
      if (key.slice(0, 7) < today.slice(0, 7)) await calendar.getByRole('button', { name: 'Previous month' }).click();
      if (key.slice(0, 7) > today.slice(0, 7)) await calendar.getByRole('button', { name: 'Next month' }).click();
      await expect(monthLabel).toHaveText(monthOf(key));
    };
    // Days from neighbouring months are also shown, so pick the one inside the shown month.
    const dayButton = (key: string) => calendar.getByRole('button', { name: new RegExp(`^${formatDate(key)}( —|$)`) }).last();

    await showMonth(start);
    await expect(dayButton(start)).toHaveAccessibleName(`${formatDate(start)} — Period (logged)`);
    await dayButton(start).click();
    const edit = dialog(page, 'Edit period');
    await expect(edit.getByLabel(/^First day/)).toHaveValue(start);
    await edit.getByRole('button', { name: 'Cancel' }).click();
    await expect(edit).toBeHidden();

    // An empty past day opens a new period prefilled with that day.
    const empty = addDays(today, -15);
    await showMonth(empty);
    await dayButton(empty).click();
    const add = periodModal(page);
    await expect(add.getByRole('heading', { name: 'Log period' })).toBeVisible();
    await expect(add.getByLabel(/^First day/)).toHaveValue(empty);
    await add.getByRole('button', { name: 'Cancel' }).click();
    await expect(add).toBeHidden();

    // Future days do nothing.
    const future = addDays(today, 2);
    await showMonth(future);
    await dayButton(future).click();
    await expect(page.getByRole('dialog')).toHaveCount(0);

    // Month navigation; the label jumps back to this month.
    const [y, m] = today.split('-').map(Number);
    const prevMonth = new Date(y, m - 2, 1).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    await monthLabel.click();
    await expect(monthLabel).toHaveText(monthOf(today));
    await calendar.getByRole('button', { name: 'Previous month' }).click();
    await expect(monthLabel).toHaveText(prevMonth);
    await calendar.getByRole('button', { name: 'Next month' }).click();
    await calendar.getByRole('button', { name: 'Next month' }).click();
    await expect(monthLabel).not.toHaveText(monthOf(today));
    await monthLabel.click();
    await expect(monthLabel).toHaveText(monthOf(today));
    expect((await stored(page)).periods).toHaveLength(1);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Diet guide
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Diet guide', () => {
  const count = (page: Page) => page.locator('main').getByText(/^\d+ guides?$/);

  test('topic chips filter the guides', async ({ page, errors }) => {
    await go(page, '/diet-guide');
    const main = page.locator('main');
    await expect(count(page)).toHaveText('11 guides');
    await main.getByRole('button', { name: 'Weight loss', exact: true }).click();
    await expect(count(page)).toHaveText('2 guides');
    await expect(page.getByRole('heading', { name: 'Berat mentok setelah beberapa bulan (plateau)' })).toBeVisible();
    await main.getByRole('button', { name: 'Period', exact: true }).click();
    await expect(count(page)).toHaveText('2 guides');
    await expect(page.getByRole('heading', { name: 'Haid telat saat diet atau IF' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Berat mentok setelah beberapa bulan (plateau)' })).toHaveCount(0);
    await main.getByRole('button', { name: 'Fasting (IF)', exact: true }).click();
    await expect(count(page)).toHaveText('3 guides');
    await main.getByRole('button', { name: 'All topics' }).click();
    await expect(count(page)).toHaveText('11 guides');
    expect(errors).toEqual([]);
  });

  test('search, search within a topic, no results and clear', async ({ page, errors }) => {
    await go(page, '/diet-guide');
    const main = page.locator('main');
    const search = page.getByLabel('Search diet guides');
    await search.fill('PSYLLIUM');
    await expect(page.getByRole('heading', { name: 'Psyllium: takaran sendok, gizi, dan rasa kenyang' })).toBeVisible();
    await expect(count(page)).not.toHaveText('11 guides');
    await expect(count(page)).not.toHaveText('0 guides');

    await main.getByRole('button', { name: 'Weight loss', exact: true }).click();
    await search.fill('zzqqxx');
    await expect(page.getByText('No guides match')).toBeVisible();
    await expect(count(page)).toHaveText('0 guides');

    await page.getByRole('button', { name: 'Clear search & topic' }).click();
    await expect(search).toHaveValue('');
    await expect(count(page)).toHaveText('11 guides');
    await expect(page.getByRole('button', { name: 'Clear search & topic' })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('slimming capsules guide compares SULEM and SingMax with product photos', async ({ page, errors }) => {
    await go(page, '/diet-guide');
    const search = page.getByLabel('Search diet guides');
    await search.fill('singmax');
    await expect(count(page)).toHaveText('1 guide');
    const guide = card(page, 'Kapsul pelangsing herbal (contoh: Flamora, SULEM, SingMax)');
    await expect(guide.getByRole('heading', { name: 'SULEM vs SingMax: apa bedanya?' })).toBeVisible();
    await expect(guide.getByRole('cell', { name: 'TR253079221 (nomor berbeda = didaftarkan sebagai produk terpisah)' })).toBeVisible();
    await expect(guide.getByRole('cell', { name: '250 / 150 / 50 / 50 mg (kemuning paling banyak)' })).toBeVisible();

    const images = guide.getByRole('img');
    await expect(images).toHaveCount(4);
    for (const image of await images.all()) {
      await image.scrollIntoViewIfNeeded();
      await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
    }
    const link = guide.getByRole('link').filter({ has: page.getByAltText(/Botol putih Kapsul SingMax/) });
    await expect(link).toHaveAttribute('href', '/personal-trainer/guides/slimming/singmax-product.webp');
    await expect(link).toHaveAttribute('target', '_blank');

    // A caption is searchable; a guide without photos shows none.
    await search.fill('deskripsi toko');
    await expect(count(page)).toHaveText('1 guide');
    await search.fill('psyllium takaran sendok');
    await expect(card(page, 'Psyllium: takaran sendok, gizi, dan rasa kenyang').getByRole('img')).toHaveCount(0);
    await search.fill('singmax zzqqxx');
    await expect(page.getByText('No guides match')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('a guide links to the medicine detail of an ingredient', async ({ page, errors }) => {
    await go(page, '/diet-guide');
    await page.getByLabel('Search diet guides').fill('psyllium');
    const guide = card(page, 'Psyllium: takaran sendok, gizi, dan rasa kenyang');
    await guide.getByRole('button', { name: 'Psyllium husk', exact: true }).click();
    const modal = page.getByRole('dialog');
    await expect(modal.getByRole('heading', { name: 'Psyllium husk', level: 2 })).toBeVisible();
    await modal.getByRole('contentinfo').getByRole('button', { name: 'Close' }).click();
    await expect(modal).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});

// Regression test for a bug found in the v1.0.0 baseline (docs/test-reports/v1.0.0).
test('meal options in the add-food form have their own accessible names', async ({ page, errors }) => {
  await seed(page);
  await go(page, '/diary');
  await card(page, 'Breakfast').getByRole('button', { name: 'Add', exact: true }).click();
  const modal = dialog(page, 'Add food');
  await modal.getByPlaceholder(/Search food/).fill('oatmeal');
  await modal.getByRole('button', { name: /Oatmeal \(masak/ }).click();
  await expect(modal.getByRole('button', { name: 'Breakfast', exact: true })).toHaveCount(1, { timeout: 2000 });
  expect(errors).toEqual([]);
});
