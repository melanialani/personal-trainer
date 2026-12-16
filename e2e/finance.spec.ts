import type { Page } from '@playwright/test';
import { expect, go, test, waitForSave } from './fixtures';
import { addDays, answerConfirm, card, dialog, seed, stored, toast, todayKey } from './helpers-food';

const input = (page: Page, label: string) => page.getByLabel(label, { exact: true });
const tile = (page: Page, label: string) => page.locator('main div.rounded-2xl').filter({ has: page.getByText(label, { exact: true }) }).first();

const GOLD = [
  { id: 'g1', date: '2026-09-01', grams: 1, pricePerGram: 2_000_000, kind: 'digital', provider: 'Pegadaian Digital' },
  { id: 'g2', date: '2026-10-01', grams: 2, pricePerGram: 2_300_000, kind: 'physical', provider: 'Antam Logam Mulia' },
];

// ---------------------------------------------------------------------------------------------------------------------
// Savings Simulator
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Finance · Savings Simulator', () => {
  test('results update as you type, amounts get dots, and the numbers come back after reload', async ({ page, errors }) => {
    await go(page, '/finance');
    await expect(page.getByRole('heading', { name: 'Savings Simulator', level: 1 })).toBeVisible();
    await expect(tile(page, 'Saved per month')).toContainText('Rp 2.000.000');

    await input(page, 'Monthly income').fill('15000000');
    await expect(input(page, 'Monthly income')).toHaveValue('15.000.000');
    await expect(tile(page, 'Saved per month')).toContainText('Rp 3.000.000');
    await input(page, 'Savings percent').fill('30');
    await expect(tile(page, 'Saved per month')).toContainText('Rp 4.500.000');
    await waitForSave(page, (data) => data?.finance?.simulator?.monthlyIncome === 15_000_000 && data.finance.simulator.savingsPercent === 30);

    // No return, raise or inflation: after 2 years the balance is exactly 24 × the monthly saving.
    await input(page, 'Yearly return').fill('0');
    await input(page, 'Yearly raise').fill('0');
    await input(page, 'Inflation').fill('0');
    await input(page, 'Years').fill('2');
    await expect(tile(page, 'After 2 years')).toContainText('Rp 108.000.000');
    await expect(tile(page, "In today's money")).toContainText('Rp 108.000.000');

    await page.reload();
    await expect(input(page, 'Monthly income')).toHaveValue('15.000.000');
    await expect(input(page, 'Savings percent')).toHaveValue('30');
    await expect(tile(page, 'After 2 years')).toContainText('Rp 108.000.000');
    expect(errors).toEqual([]);
  });

  test('invalid input shows an error, keeps the last valid results and saves nothing', async ({ page, errors }) => {
    await go(page, '/finance');
    await input(page, 'Monthly income').fill('');
    await expect(page.getByText('Enter your monthly income')).toBeVisible();
    await expect(page.getByText('Fix the highlighted fields')).toBeVisible();
    await expect(tile(page, 'Saved per month')).toContainText('Rp 2.000.000');

    await input(page, 'Monthly income').fill('abc');
    await expect(input(page, 'Monthly income')).toHaveValue('');
    await input(page, 'Monthly income').fill('8000000');
    await input(page, 'Savings percent').fill('150');
    await expect(page.getByText('Enter 0% to 100%')).toBeVisible();
    await input(page, 'Years').fill('0');
    await expect(page.getByText('Enter 1 to 50')).toBeVisible();
    await input(page, 'Yearly return').fill('45');
    await expect(page.getByText('Enter -20% to 30%')).toBeVisible();

    const data = await stored(page);
    expect(data.finance.simulator).toMatchObject({ monthlyIncome: 8_000_000, savingsPercent: 20, years: 10, annualReturnPercent: 4.5 });
    expect(errors).toEqual([]);
  });

  test('scenario table: Use switches the savings rate; return presets fill the return', async ({ page, errors }) => {
    await go(page, '/finance');
    const scenarios = card(page, 'If you save … of your income, after 10 years');
    await expect(scenarios.locator('tbody tr')).toHaveCount(5);
    await expect(scenarios.locator('tr[aria-current="true"]')).toContainText('20%');
    await scenarios.getByRole('button', { name: 'Use 30%' }).click();
    await expect(input(page, 'Savings percent')).toHaveValue('30');
    await expect(scenarios.locator('tr[aria-current="true"]')).toContainText('30%');

    // Higher savings rates always end higher.
    const finals = await scenarios.locator('tbody tr td:nth-child(4)').allTextContents();
    const amounts = finals.map((text) => Number(text.replace(/\D/g, '')));
    expect([...amounts].sort((a, b) => a - b)).toEqual(amounts);

    await page.getByRole('group', { name: 'Return presets' }).getByRole('button', { name: /Time deposit/ }).click();
    await expect(input(page, 'Yearly return')).toHaveValue('3');
    await waitForSave(page, (data) => data?.finance?.simulator?.annualReturnPercent === 3 && data.finance.simulator.savingsPercent === 30);
    expect(errors).toEqual([]);
  });

  test('links to the emergency fund and shows how long filling it takes', async ({ page, errors }) => {
    await seed(page, { finance: { emergency: { monthlyExpenses: 5_000_000, currentFund: 0, monthlyTopUp: 0 } } });
    await go(page, '/finance');
    // Target 3 × 5 jt = 15 jt; default saving 2 jt / month → 8 months.
    await expect(card(page, 'Emergency fund first')).toContainText('Rp 15.000.000');
    await expect(card(page, 'Emergency fund first')).toContainText('about 8 months');
    await card(page, 'Emergency fund first').getByRole('link', { name: /Open emergency fund/ }).click();
    await expect(page).toHaveURL(/#\/finance\/emergency$/);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Emergency Fund
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Finance · Emergency Fund', () => {
  test('empty until expenses are entered; the target follows the situation and a custom choice', async ({ page, errors }) => {
    await go(page, '/finance/emergency');
    await expect(page.getByText('Enter your monthly expenses', { exact: true }).last()).toBeVisible();

    await input(page, 'Monthly expenses').fill('6000000');
    await expect(tile(page, 'Target')).toContainText('Rp 18.000.000');
    await expect(tile(page, 'Target')).toContainText('3 months of expenses (recommended)');

    await page.getByLabel('Children or parents depend on me').check();
    await expect(tile(page, 'Target')).toContainText('Rp 36.000.000');
    await page.getByLabel('Irregular income (freelance, business, commission)').check();
    await expect(tile(page, 'Target')).toContainText('Rp 72.000.000');

    await input(page, 'Target months').selectOption('9');
    await expect(tile(page, 'Target')).toContainText('Rp 54.000.000');
    await expect(tile(page, 'Target')).not.toContainText('recommended');

    await input(page, 'Saved so far').fill('14000000');
    await input(page, 'Add each month').fill('2000000');
    await expect(tile(page, 'Still needed')).toContainText('Rp 40.000.000');
    await expect(tile(page, 'Full in')).toContainText('20 months');
    const keep = card(page, 'Where to keep it');
    await expect(keep).toContainText('Rp 2.800.000');
    await expect(keep).toContainText('Rp 6.000.000');
    await expect(keep).toContainText('Rp 45.200.000');

    await waitForSave(page, (data) => data?.finance?.emergency?.targetMonths === 9 && data.finance.emergency.monthlyTopUp === 2_000_000);
    await page.reload();
    await expect(input(page, 'Monthly expenses')).toHaveValue('6.000.000');
    await expect(page.getByLabel('Irregular income (freelance, business, commission)')).toBeChecked();
    expect(errors).toEqual([]);
  });

  test('a full fund says so; an empty amount shows an error and saves nothing', async ({ page, errors }) => {
    await seed(page, { finance: { emergency: { monthlyExpenses: 4_000_000, currentFund: 20_000_000, monthlyTopUp: 500_000 } } });
    await go(page, '/finance/emergency');
    await expect(tile(page, 'Full in')).toContainText('Full');
    await expect(tile(page, 'Saved')).toContainText('100%');

    await input(page, 'Saved so far').fill('');
    await expect(page.getByText('Enter 0 if you have none yet')).toBeVisible();
    await input(page, 'Monthly expenses').fill('');
    await expect(page.getByText('Fix the highlighted fields')).toBeVisible();
    await page.waitForTimeout(300);
    expect((await stored(page)).finance.emergency).toMatchObject({ monthlyExpenses: 4_000_000, currentFund: 20_000_000 });
    expect(errors).toEqual([]);
  });
});

/** Mocks the world gold price sources; returns a counter of gold-api requests. `fail` answers 503. */
const mockWorldPrice = async (page: Page, mode: 'ok' | 'fail') => {
  const calls = { count: 0 };
  const cors = { 'access-control-allow-origin': '*' };
  await page.route('**/api.gold-api.com/**', (route) => {
    calls.count += 1;
    return mode === 'fail'
      ? route.fulfill({ status: 503, headers: cors, body: 'busy' })
      : route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ price: 3110.34768, updatedAt: '2026-12-14T07:48:00Z' }) });
  });
  await page.route('**/api.frankfurter.dev/**', (route) =>
    mode === 'fail'
      ? route.fulfill({ status: 503, headers: cors, body: 'busy' })
      : route.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify({ date: '2026-12-11', rates: { IDR: 20_000 } }) }),
  );
  return calls;
};

// ---------------------------------------------------------------------------------------------------------------------
// Gold
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Finance · Gold', () => {
  test.beforeEach(async ({ page }) => {
    await mockWorldPrice(page, 'ok');
  });

  test('world price: shown from both sources, cached for the next visit, and usable as today\'s price', async ({ page, errors }) => {
    await page.unrouteAll();
    const calls = await mockWorldPrice(page, 'ok');
    await seed(page, { finance: { goldPurchases: GOLD } });
    await go(page, '/finance/gold');
    // 3.110,34768 USD/oz × 20.000 ÷ 31,1034768 = Rp 2.000.000 / g
    const world = card(page, 'World gold price today');
    await expect(page.getByTestId('world-gold-price')).toHaveText(/≈ Rp 2\.000\.000/);
    await expect(world).toContainText('gold-api.com');
    await world.getByRole('button', { name: "Use as today's price" }).click();
    await expect(toast(page, 'World price used')).toBeVisible();
    await expect(tile(page, 'Worth today')).toContainText('Rp 6.000.000');
    await waitForSave(page, (data) => data?.finance?.goldBuybackPrice === 2_000_000 && data.finance.goldPriceDate === todayKey());

    // Reopening within the hour uses the cached price (the dev server's StrictMode may fetch twice on the first load).
    const afterFirstLoad = calls.count;
    expect(afterFirstLoad).toBeGreaterThan(0);
    await page.reload();
    await expect(page.getByTestId('world-gold-price')).toHaveText(/≈ Rp 2\.000\.000/);
    await page.waitForTimeout(500);
    expect(calls.count).toBe(afterFirstLoad);
    await world.getByRole('button', { name: 'Refresh world gold price' }).click();
    await expect.poll(() => calls.count).toBe(afterFirstLoad + 1);
    expect(errors).toEqual([]);
  });

  test('world price: a failure shows a friendly message and manual entry still works', async ({ page, errors }) => {
    await page.unrouteAll();
    await mockWorldPrice(page, 'fail');
    await go(page, '/finance/gold');
    await expect(page.getByText('Could not load the world price')).toBeVisible();
    await expect(page.getByTestId('world-gold-price')).toHaveCount(0);
    await page.getByRole('button', { name: 'Update price' }).click();
    await dialog(page, "Today's gold price").getByLabel('Buyback price per gram').fill('2100000');
    await dialog(page, "Today's gold price").getByRole('button', { name: 'Save' }).click();
    await expect(toast(page, 'Gold price updated')).toBeVisible();

    // Service back: Refresh loads it.
    await page.unrouteAll();
    await mockWorldPrice(page, 'ok');
    await card(page, 'World gold price today').getByRole('button', { name: 'Refresh world gold price' }).click();
    await expect(page.getByTestId('world-gold-price')).toHaveText(/≈ Rp 2\.000\.000/);
    await expect(page.getByText('Could not load the world price')).toHaveCount(0);
    expect(errors.filter((error) => !/503|busy/i.test(error))).toEqual([]);
  });

  test('adds a purchase after validation; cancel adds nothing', async ({ page, errors }) => {
    await go(page, '/finance/gold');
    await expect(page.getByText('No gold purchases yet')).toBeVisible();

    await page.getByRole('button', { name: 'Add purchase' }).click();
    let modal = dialog(page, 'Add gold purchase');
    await modal.getByLabel('Grams').fill('1');
    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    expect((await stored(page))?.finance?.goldPurchases ?? []).toEqual([]);

    await page.getByRole('button', { name: 'Add purchase' }).click();
    modal = dialog(page, 'Add gold purchase');
    const save = modal.getByRole('button', { name: 'Save' });
    await expect(save).toBeDisabled();
    await modal.getByLabel('Grams').fill('0');
    await modal.getByLabel('Price per gram').fill('2500000');
    await expect(modal.getByText('Enter 0,001 to 100.000 g')).toBeVisible();
    await expect(save).toBeDisabled();
    await modal.getByLabel('Grams').fill('2.5');
    await modal.getByLabel('Price per gram').fill('500');
    await expect(modal.getByText(/Enter Rp 1\.000 to/)).toBeVisible();
    await expect(save).toBeDisabled();
    await modal.getByLabel('Price per gram').fill('2500000');
    await expect(modal.getByLabel('Price per gram')).toHaveValue('2.500.000');
    await modal.getByLabel('Purchase date').fill(addDays(todayKey(), 1));
    await expect(modal.getByText('Date cannot be in the future')).toBeVisible();
    await expect(save).toBeDisabled();
    await modal.getByLabel('Purchase date').fill(todayKey());
    await modal.getByRole('button', { name: 'Physical bar' }).click();
    await modal.getByLabel('Bought from').fill('Antam Logam Mulia');
    await expect(modal).toContainText('Rp 6.250.000');
    await save.click();
    await expect(toast(page, 'Purchase added')).toBeVisible();

    await expect(card(page, 'Purchases').locator('tbody tr')).toHaveCount(1);
    await expect(tile(page, 'Total gold')).toContainText('2,5 g');
    await expect(tile(page, 'Total paid')).toContainText('Rp 6.250.000');
    await waitForSave(page, (data) => data?.finance?.goldPurchases?.length === 1);
    expect((await stored(page)).finance.goldPurchases[0]).toMatchObject({ date: todayKey(), grams: 2.5, pricePerGram: 2_500_000, kind: 'physical', provider: 'Antam Logam Mulia' });
    expect(errors).toEqual([]);
  });

  test('summary with a buyback price; edit keeps the id; delete only after confirming', async ({ page, errors }) => {
    await seed(page, { finance: { goldPurchases: GOLD } });
    await go(page, '/finance/gold');
    await expect(tile(page, 'Total gold')).toContainText('3 g');
    await expect(tile(page, 'Total paid')).toContainText('Rp 6.600.000');
    await expect(tile(page, 'Total paid')).toContainText('Average Rp 2.200.000/g');
    await expect(tile(page, 'Worth today')).toContainText("Set today's buyback price");
    await expect(page.getByText(/of digital gold/)).toHaveCount(0);

    // Price: empty / too low is refused, a valid one values the gold.
    await page.getByRole('button', { name: 'Update price' }).click();
    const priceModal = dialog(page, "Today's gold price");
    await expect(priceModal.getByRole('button', { name: 'Save' })).toBeDisabled();
    await priceModal.getByLabel('Buyback price per gram').fill('10');
    await expect(priceModal.getByRole('button', { name: 'Save' })).toBeDisabled();
    await priceModal.getByLabel('Buyback price per gram').fill('2100000');
    await priceModal.getByRole('button', { name: 'Save' }).click();
    await expect(tile(page, 'Worth today')).toContainText('Rp 6.300.000');
    await expect(tile(page, 'Gain / loss')).toContainText('−Rp 300.000');
    await expect(page.getByText('Below what you paid')).toBeVisible();

    // Edit the digital purchase.
    const digitalRow = card(page, 'Purchases').locator('tbody tr').filter({ hasText: 'Digital' });
    await digitalRow.getByRole('button', { name: 'Edit gold purchase' }).click();
    const edit = dialog(page, 'Edit gold purchase');
    await expect(edit.getByLabel('Grams')).toHaveValue('1');
    await edit.getByLabel('Grams').fill('5');
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(toast(page, 'Purchase updated')).toBeVisible();
    await expect(tile(page, 'Total gold')).toContainText('7 g');
    // 5 g of digital gold or more suggests printing a bar.
    await expect(page.getByText(/You hold 5 g of digital gold/)).toBeVisible();
    await waitForSave(page, (data) => data?.finance?.goldPurchases?.find((p: { id: string }) => p.id === 'g1')?.grams === 5);

    // Delete: cancel keeps it, confirm removes it.
    const physicalRow = card(page, 'Purchases').locator('tbody tr').filter({ hasText: 'Physical' });
    await physicalRow.getByRole('button', { name: 'Delete gold purchase' }).click();
    await answerConfirm(page, 'Delete item?', 'Cancel');
    await expect(card(page, 'Purchases').locator('tbody tr')).toHaveCount(2);
    await physicalRow.getByRole('button', { name: 'Delete gold purchase' }).click();
    await answerConfirm(page, 'Delete item?', 'Delete');
    await expect(card(page, 'Purchases').locator('tbody tr')).toHaveCount(1);
    await waitForSave(page, (data) => data?.finance?.goldPurchases?.length === 1 && data.finance.goldBuybackPrice === 2_100_000);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Invest
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Finance · Invest', () => {
  test('starts with Rp 50 juta, moderate, 10 years; a profile choice is saved and kept after reload', async ({ page, errors }) => {
    await go(page, '/finance/invest');
    await expect(page.getByRole('heading', { name: 'Invest', level: 1 })).toBeVisible();
    await expect(input(page, 'Money to invest')).toHaveValue('50.000.000');
    await expect(page.getByRole('radio', { name: /Moderate/ })).toHaveAttribute('aria-checked', 'true');
    await expect(tile(page, 'After 10 years')).toContainText('Rp 97.124.702');

    const profiles = card(page, 'All three profiles after 10 years');
    await expect(profiles.locator('tbody tr')).toHaveCount(3);
    await expect(profiles.locator('tr[aria-current="true"]')).toContainText('Moderate');

    await page.getByRole('radio', { name: /Conservative/ }).click();
    await expect(tile(page, 'After 10 years')).toContainText('Rp 87.248.776');
    await expect(profiles.locator('tr[aria-current="true"]')).toContainText('Conservative');
    await waitForSave(page, (data) => data?.finance?.invest?.profile === 'conservative');

    await profiles.getByRole('button', { name: 'Use Aggressive' }).click();
    await expect(page.getByRole('radio', { name: /Aggressive/ })).toHaveAttribute('aria-checked', 'true');
    await waitForSave(page, (data) => data?.finance?.invest?.profile === 'aggressive');

    await page.reload();
    await expect(page.getByRole('radio', { name: /Aggressive/ })).toHaveAttribute('aria-checked', 'true');
    expect(errors).toEqual([]);
  });

  test('own split: a total other than 100% is refused; 100% saves; scenarios change the result', async ({ page, errors }) => {
    await go(page, '/finance/invest');
    await page.getByRole('radio', { name: /My own split/ }).click();
    await waitForSave(page, (data) => data?.finance?.invest?.profile === 'custom');

    await input(page, 'Money market fund / deposit share').fill('100');
    await expect(page.getByText('The shares add up to 185%; make them 100%')).toBeVisible();
    for (const name of ['Retail gov. bonds / bond fund', 'Gold', 'Stock index fund / ETF']) await input(page, `${name} share`).fill('0');
    await input(page, 'Individual stocks share').fill('');
    await expect(page.getByText('Enter 0 to 100')).toBeVisible();
    let data = await stored(page);
    expect(data.finance.invest.custom).toEqual({ moneyMarket: 15, bonds: 35, gold: 15, indexFund: 30, stocks: 5 });

    await input(page, 'Individual stocks share').fill('0');
    await expect(page.getByText('Total: 100%')).toBeVisible();
    await waitForSave(page, (d) => d?.finance?.invest?.custom?.moneyMarket === 100 && d.finance.invest.custom.stocks === 0);

    // 100% money market for 1 year: 3,75% (base) / 2,5% (pessimistic) of Rp 50 juta.
    await input(page, 'Years').fill('1');
    await expect(tile(page, 'After 1 year')).toContainText('Rp 51.875.000');
    await page.getByRole('group', { name: 'Scenario' }).getByRole('button', { name: 'Pessimistic' }).click();
    await expect(page).toHaveURL(/scenario=pessimistic/);
    await expect(tile(page, 'After 1 year')).toContainText('Rp 51.250.000');
    await expect(card(page, 'All three profiles after 1 year').locator('tbody tr')).toHaveCount(4);

    data = await stored(page);
    expect(data.finance.invest).toMatchObject({ profile: 'custom', years: 1, amount: 50_000_000 });
    expect(errors).toEqual([]);
  });

  test('invalid money and years show errors and save nothing; a monthly top-up is added', async ({ page, errors }) => {
    await go(page, '/finance/invest');
    await input(page, 'Money to invest').fill('');
    await expect(page.getByText('Enter the amount to invest')).toBeVisible();
    await input(page, 'Money to invest').fill('50000');
    await expect(page.getByText(/^Enter Rp 100\.000 to/)).toBeVisible();
    await input(page, 'Years').fill('0');
    await expect(page.getByText('Enter 1 to 50')).toBeVisible();
    await input(page, 'Inflation').fill('45');
    await expect(page.getByText('Enter 0% to 30%')).toBeVisible();
    await expect(page.getByText('Fix the highlighted fields')).toBeVisible();
    await expect(tile(page, 'After 10 years')).toContainText('Rp 97.124.702');
    let data = await stored(page);
    expect(data.finance.invest).toMatchObject({ amount: 50_000_000, years: 10, inflationPercent: 3 });

    await input(page, 'Money to invest').fill('20000000');
    await input(page, 'Years').fill('2');
    await input(page, 'Inflation').fill('3');
    await input(page, 'Monthly top-up').fill('1000000');
    await expect(tile(page, 'After 2 years')).toContainText('put in Rp 44.000.000');
    data = await stored(page);
    expect(data.finance.invest).toMatchObject({ amount: 20_000_000, monthlyTopUp: 1_000_000, years: 2 });
    expect(errors).toEqual([]);
  });

  test('tabs: history, instruments, apps and how-to; Back returns to the previous tab', async ({ page, errors }) => {
    await go(page, '/finance/invest');
    await page.getByRole('button', { name: 'Past 10 years' }).click();
    await expect(page).toHaveURL(/tab=history/);
    await expect(card(page, 'Rp 10 juta at the end of 2016, 10 years later')).toBeVisible();
    await expect(tile(page, 'Cash at home')).toContainText('Rp 10.000.000');
    await expect(page.getByRole('heading', { name: 'Proyeksi 2027–2036: tiga skenario' })).toBeVisible();

    await page.getByRole('button', { name: 'Instruments' }).click();
    await expect(page.getByRole('heading', { name: 'Beda deposito, reksa dana, SBN, saham, dan emas — ringkas' })).toBeVisible();
    await page.getByRole('button', { name: 'Apps' }).click();
    await expect(page.getByRole('heading', { name: 'Tring! by Pegadaian' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Stockbit', exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'How to start' }).click();
    await expect(page.getByRole('heading', { name: 'Cara membuka rekening saham (Stockbit, Ajaib, IPOT, dll.)' })).toBeVisible();

    await page.goBack();
    await expect(page).toHaveURL(/tab=apps/);
    await expect(page.getByRole('heading', { name: 'Tring! by Pegadaian' })).toBeVisible();
    await page.goBack();
    await page.goBack();
    await page.goBack();
    await expect(page).toHaveURL(/#\/finance\/invest$/);
    await expect(tile(page, 'After 10 years')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the plan points to the emergency fund still missing', async ({ page, errors }) => {
    await seed(page, { finance: { emergency: { monthlyExpenses: 5_000_000, currentFund: 5_000_000, monthlyTopUp: 0 } } });
    await go(page, '/finance/invest');
    // Target 3 × 5 jt = 15 jt, 5 jt saved → 10 jt to go.
    await expect(card(page, 'Before you invest')).toContainText('You still need Rp 10.000.000 for yours.');
    await card(page, 'Before you invest').getByRole('link', { name: /Emergency fund/ }).click();
    await expect(page).toHaveURL(/#\/finance\/emergency$/);
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------------------------------------------------------------
// Finance Guide
// ---------------------------------------------------------------------------------------------------------------------
test.describe('Finance · Guide', () => {
  test('search and topics narrow the guides; no match shows an empty state; clear resets', async ({ page, errors }) => {
    await go(page, '/finance/guide');
    await expect(page.getByText('24 guides')).toBeVisible();

    await page.getByRole('button', { name: 'Gold', exact: true }).click();
    await expect(page.getByText('2 guides')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Emas online (digital) atau emas fisik?' })).toBeVisible();
    await expect(page).toHaveURL(/topic=gold/);

    await page.getByRole('button', { name: 'All topics' }).click();
    await page.getByLabel('Search finance guides').fill('LPS');
    await expect(page.getByRole('heading', { name: 'Tempat menyimpan uang: tabungan, deposito, reksa dana pasar uang, SBN' })).toBeVisible();

    await page.getByLabel('Search finance guides').fill('');
    await page.getByRole('button', { name: 'Investing', exact: true }).click();
    await expect(page.getByText('14 guides')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Cara membeli SBN ritel (ORI, SR, SBR, ST)' })).toBeVisible();
    await page.getByRole('button', { name: 'All topics' }).click();

    await page.getByLabel('Search finance guides').fill('zzzz tidak ada');
    await expect(page.getByText('No guides match')).toBeVisible();
    await page.getByRole('button', { name: 'Clear search & topic' }).click();
    await expect(page.getByText('24 guides')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('the module is on the picker and opens on the simulator', async ({ page, errors }) => {
    await go(page, '/');
    await page.getByRole('navigation', { name: 'Modules' }).last().getByRole('link', { name: /^Finance/ }).click();
    await expect(page).toHaveURL(/#\/finance$/);
    await expect(page.getByRole('heading', { name: 'Savings Simulator', level: 1 })).toBeVisible();
    expect(errors).toEqual([]);
  });
});
