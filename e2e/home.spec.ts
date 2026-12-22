import type { Page } from '@playwright/test';
import { expect, go, test, waitForSave } from './fixtures';
import { answerConfirm, card, dialog, seed, stored, toast } from './helpers-food';

const ROUTE = '/home/electricity';
const tile = (page: Page, label: string) => page.locator('main div.rounded-2xl').filter({ has: page.getByText(label, { exact: true }) }).first();

const HEATER = {
  id: 'a1',
  name: 'Water heater',
  watts: 2400,
  usageMode: 'measured',
  minutesPerDay: 0,
  measuredKwh: 57.15,
  measuredDays: 352,
  minutesPerUse: 10,
  plugAmps: 16,
};
const COOKER = { id: 'a2', name: 'Rice cooker', watts: 300, usageMode: 'minutes', minutesPerDay: 60, measuredKwh: 0, measuredDays: 0, minutesPerUse: 0, plugAmps: 0 };

test.describe('Home · Electricity', () => {
  test('module picker opens the Home module on the Electricity page', async ({ page, errors }) => {
    await go(page, '/');
    await page.locator('main').getByRole('navigation', { name: 'Modules' }).getByRole('link', { name: /^Home/ }).click();
    await expect(page.getByRole('heading', { name: 'Electricity', level: 1 })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('data-accent', 'home');
    expect(errors).toEqual([]);
  });

  test('empty page: Add example adds the water heater with its costs, plug check and saved data', async ({ page, errors }) => {
    await go(page, ROUTE);
    await expect(page.getByText('No appliances yet')).toBeVisible();
    await page.getByRole('button', { name: 'Add example' }).click();
    await expect(toast(page, 'Example added')).toBeVisible();

    const heater = card(page, 'Instant water heater (Electrolux EWE241MX)');
    await expect(heater).toContainText('2.400 W');
    await expect(heater).toContainText('Rp 235'); // per day
    await expect(heater).toContainText('Rp 7.134'); // per month
    await expect(heater).toContainText('Rp 85.614'); // per year
    await expect(heater).toContainText('Per use (10 min)');
    await expect(heater).toContainText('Rp 578'); // one 10-minute shower = 0,4 kWh
    await expect(heater.getByText('Plug OK')).toBeVisible();
    await expect(heater).toContainText('10,9 A of 16 A (68%)');
    await expect(tile(page, 'Per month')).toContainText('Rp 7.134');

    // Example button disappears once it is in the list.
    await expect(page.getByRole('button', { name: 'Add example' })).toHaveCount(0);
    await waitForSave(page, (data) => data?.home?.appliances?.length === 1 && data.home.appliances[0].measuredKwh === 57.15);
    expect(errors).toEqual([]);
  });

  test('add an appliance by minutes a day; totals add up; data survives reload', async ({ page, errors }) => {
    await seed(page, { home: { tariffId: 'r1-1300', customTariff: 0, appliances: [HEATER] } });
    await go(page, ROUTE);
    await page.getByRole('button', { name: 'Add appliance' }).first().click();
    const modal = dialog(page, 'Add appliance');
    await modal.getByLabel('Appliance name').fill('  Rice cooker ');
    await modal.getByLabel('Watts').fill('300');
    await modal.getByLabel('Minutes a day').fill('60');
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(modal).toBeHidden();
    await expect(toast(page, 'Appliance added')).toBeVisible();

    const cooker = card(page, 'Rice cooker');
    // 0,3 kWh a day × Rp 1.444,70.
    await expect(cooker).toContainText('Rp 433');
    await expect(cooker).toContainText('Not on a smart plug or extension');
    await expect(cooker).toContainText('Runs a day');
    // Heater 234,56 + cooker 433,41 a day.
    await expect(tile(page, 'Per day')).toContainText('Rp 668');

    await waitForSave(page, (data) => data?.home?.appliances?.length === 2);
    const data = await stored(page);
    expect(data.home.appliances[1]).toMatchObject({ name: 'Rice cooker', watts: 300, usageMode: 'minutes', minutesPerDay: 60, measuredKwh: 0, plugAmps: 0 });
    await page.reload();
    await expect(card(page, 'Rice cooker')).toContainText('Rp 433');
    expect(errors).toEqual([]);
  });

  test('invalid form: errors show and nothing is saved', async ({ page, errors }) => {
    await seed(page, { home: { tariffId: 'r1-1300', customTariff: 0, appliances: [] } });
    await go(page, ROUTE);
    await page.getByRole('button', { name: 'Add appliance' }).first().click();
    const modal = dialog(page, 'Add appliance');
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(modal.getByText('Enter a name')).toBeVisible();
    await expect(modal.getByText('Enter the watts')).toBeVisible();
    await expect(modal.getByText('Enter the minutes a day')).toBeVisible();

    await modal.getByLabel('Appliance name').fill('Heater');
    await modal.getByLabel('Watts').fill('40000');
    await expect(modal.getByText(/^Enter 1 to 30\.000/)).toBeVisible();
    await modal.getByLabel('Watts').fill('2400');
    await modal.getByRole('button', { name: 'Measured kWh' }).click();
    await modal.getByLabel('kWh measured').fill('100');
    await modal.getByLabel('Days measured').fill('1');
    await expect(modal.getByText(/running non-stop/)).toBeVisible();
    await modal.getByLabel('Days measured').fill('1.5');
    await expect(modal.getByText('Enter whole days')).toBeVisible();
    await modal.getByRole('button', { name: 'Save' }).click();
    await expect(modal).toBeVisible();

    await modal.getByRole('button', { name: 'Cancel' }).click();
    await expect(modal).toBeHidden();
    await expect(page.getByText('No appliances yet')).toBeVisible();
    expect((await stored(page)).home.appliances).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('plug warnings: overloaded, near the limit and hardly-used readings', async ({ page, errors }) => {
    await seed(page, {
      home: {
        tariffId: 'r1-1300',
        customTariff: 0,
        appliances: [
          { ...HEATER, id: 'b1', name: 'Big heater', watts: 4500 },
          { ...HEATER, id: 'b2', name: 'Kettle', watts: 3300, measuredKwh: 10, measuredDays: 30 },
          { ...HEATER, id: 'b3', name: 'December heater', measuredKwh: 0.31, measuredDays: 18 },
        ],
      },
    });
    await go(page, ROUTE);
    await expect(card(page, 'Big heater').getByText('Plug overloaded')).toBeVisible();
    await expect(card(page, 'Big heater')).toContainText('more than the plug is rated for');
    await expect(card(page, 'Kettle').getByText('Plug near its limit')).toBeVisible();
    await expect(card(page, 'December heater')).toContainText('Under a minute a day at full power');
    await expect(card(page, 'Big heater')).not.toContainText('Under a minute a day');
    expect(errors).toEqual([]);
  });

  test('edit keeps the id; delete only after confirming', async ({ page, errors }) => {
    await seed(page, { home: { tariffId: 'r1-1300', customTariff: 0, appliances: [HEATER, COOKER] } });
    await go(page, ROUTE);
    await page.getByRole('button', { name: 'Edit Rice cooker' }).click();
    const edit = dialog(page, 'Edit appliance');
    await expect(edit.getByLabel('Watts')).toHaveValue('300');
    await edit.getByLabel('Minutes a day').fill('120');
    await edit.getByLabel('Plugged into').selectOption('10');
    await edit.getByRole('button', { name: 'Save' }).click();
    await expect(toast(page, 'Appliance updated')).toBeVisible();
    await expect(card(page, 'Rice cooker')).toContainText('Rp 867');
    await expect(card(page, 'Rice cooker').getByText('Plug OK')).toBeVisible();
    await waitForSave(page, (data) => data?.home?.appliances?.[1]?.minutesPerDay === 120);
    expect((await stored(page)).home.appliances[1]).toMatchObject({ id: 'a2', plugAmps: 10 });

    await page.getByRole('button', { name: 'Delete Rice cooker' }).click();
    await answerConfirm(page, 'Delete item?', 'Cancel');
    await expect(card(page, 'Rice cooker')).toBeVisible();
    await page.getByRole('button', { name: 'Delete Rice cooker' }).click();
    await answerConfirm(page, 'Delete item?', 'Delete');
    await expect(card(page, 'Rice cooker')).toHaveCount(0);
    await waitForSave(page, (data) => data?.home?.appliances?.length === 1 && data.home.appliances[0].id === 'a1');
    expect(errors).toEqual([]);
  });

  test('tariff: another group changes the costs; own rate is required and saved', async ({ page, errors }) => {
    await seed(page, { home: { tariffId: 'r1-1300', customTariff: 0, appliances: [COOKER] } });
    await go(page, ROUTE);
    await page.getByLabel('Tariff').selectOption('r2-3500');
    // 0,3 kWh × Rp 1.699,53.
    await expect(card(page, 'Rice cooker')).toContainText('Rp 510');
    await waitForSave(page, (data) => data?.home?.tariffId === 'r2-3500');

    await page.getByLabel('Tariff').selectOption('custom');
    await expect(page.getByText('Enter your rate per kWh').first()).toBeVisible();
    await expect(tile(page, 'Per day')).toContainText('Rp 0');
    await page.getByLabel('Rate per kWh').fill('200000');
    await expect(page.getByText('Enter Rp 1 to Rp 100.000 per kWh')).toBeVisible();
    await page.getByLabel('Rate per kWh').fill('2000');
    await expect(card(page, 'Rice cooker')).toContainText('Rp 600');
    await waitForSave(page, (data) => data?.home?.tariffId === 'custom' && data.home.customTariff === 2000);
    await page.reload();
    await expect(page.getByLabel('Rate per kWh')).toHaveValue('2000');
    expect(errors).toEqual([]);
  });
});
