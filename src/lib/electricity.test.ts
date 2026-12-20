import { describe, expect, it } from 'vitest';
import { EXAMPLE_APPLIANCE, TARIFFS } from '../data/electricity';
import type { Appliance } from '../types';
import {
  applianceCost,
  applianceToDraft,
  checkPlug,
  createDefaultHome,
  createEmptyApplianceDraft,
  createExampleAppliance,
  draftToAppliance,
  homeTotals,
  kwhPerDay,
  normalizeAppliance,
  normalizeHome,
  tariffPrice,
  usageHint,
  validateAppliance,
  type ApplianceDraft,
} from './electricity';

const RATE = 1444.7;
const example = createExampleAppliance('ex');
const minutesAppliance: Appliance = {
  id: 'rc',
  name: 'Rice cooker',
  watts: 300,
  usageMode: 'minutes',
  minutesPerDay: 60,
  measuredKwh: 0,
  measuredDays: 0,
  minutesPerUse: 0,
  plugAmps: 0,
};

describe('tariffs', () => {
  it('has the Q4 2026 PLN household rates and a 1.300–2.200 VA default', () => {
    expect(TARIFFS.map((t) => t.pricePerKwh)).toEqual([415, 605, 1352, 1444.7, 1699.53, 0]);
    expect(tariffPrice(createDefaultHome())).toBe(RATE);
  });

  it('uses the own rate for "custom", 0 when it is not set', () => {
    expect(tariffPrice({ tariffId: 'custom', customTariff: 1500 })).toBe(1500);
    expect(tariffPrice({ tariffId: 'custom', customTariff: 0 })).toBe(0);
  });
});

describe('costs', () => {
  it('works out the water heater example from the smart plug reading', () => {
    const cost = applianceCost(example, RATE);
    expect(cost.kwhPerDay).toBeCloseTo(57.15 / 352, 6);
    expect(cost.perDay).toBeCloseTo(234.56, 1);
    expect(cost.perMonth).toBeCloseTo(7134.6, 0);
    expect(cost.perYear).toBeCloseTo(85_615, -1);
    // One 10-minute shower at 2.4 kW = 0.4 kWh.
    expect(cost.perUse).toBeCloseTo(0.4 * RATE, 6);
    // ~4 minutes a day at full power.
    expect(cost.minutesPerDay).toBeCloseTo(4.06, 2);
  });

  it('turns minutes a day into kWh; no use length gives no per-use cost', () => {
    expect(kwhPerDay(minutesAppliance)).toBeCloseTo(0.3, 10);
    const cost = applianceCost(minutesAppliance, 1000);
    expect(cost.perDay).toBeCloseTo(300, 6);
    expect(cost.perUse).toBeNull();
    expect(cost.minutesPerDay).toBeCloseTo(60, 6);
  });

  it('adds up every appliance; zero rate gives zero cost', () => {
    const totals = homeTotals([example, minutesAppliance], 1000);
    expect(totals.perDay).toBeCloseTo((57.15 / 352 + 0.3) * 1000, 6);
    expect(totals.perYear).toBeCloseTo(totals.perDay * 365, 6);
    expect(homeTotals([example], 0).perMonth).toBe(0);
    expect(homeTotals([], RATE).perDay).toBe(0);
  });
});

describe('plug check', () => {
  it('2400 W on 16 A is within the 80% limit', () => {
    const check = checkPlug(2400, 16);
    expect(check.status).toBe('ok');
    expect(check.amps).toBeCloseTo(10.91, 2);
    expect(check.load).toBeCloseTo(0.68, 2);
    expect(check.safeWatts).toBeCloseTo(2816, 6);
  });

  it('flags a plug near or over its rating, and nothing for the wall socket', () => {
    expect(checkPlug(3300, 16).status).toBe('tight');
    expect(checkPlug(4500, 16).status).toBe('over');
    expect(checkPlug(2400, 10).status).toBe('over');
    expect(checkPlug(2816, 16).status).toBe('ok');
    expect(checkPlug(2400, 0).status).toBe('none');
  });
});

describe('usage hint', () => {
  it('warns when measured use is under a minute a day at full power', () => {
    expect(usageHint({ ...example, measuredKwh: 0.31, measuredDays: 18 })).toBe('low');
    expect(usageHint(example)).toBe('none');
    expect(usageHint({ ...example, measuredKwh: 0 })).toBe('none');
    expect(usageHint({ ...minutesAppliance, minutesPerDay: 0 })).toBe('none');
  });
});

describe('validateAppliance', () => {
  const valid: ApplianceDraft = { ...createEmptyApplianceDraft(), name: 'Heater', watts: 2400, minutesPerDay: 20 };

  it('accepts a complete draft in either mode', () => {
    expect(validateAppliance(valid)).toEqual({});
    expect(validateAppliance({ ...valid, usageMode: 'measured', measuredKwh: 57.15, measuredDays: 352 })).toEqual({});
  });

  it('asks for the missing fields', () => {
    const errors = validateAppliance(createEmptyApplianceDraft());
    expect(errors).toMatchObject({ name: 'Enter a name', watts: 'Enter the watts', minutesPerDay: 'Enter the minutes a day' });
    expect(validateAppliance({ ...valid, name: '   ' }).name).toBe('Enter a name');
    expect(validateAppliance({ ...valid, usageMode: 'measured' })).toMatchObject({ measuredKwh: 'Enter the kWh', measuredDays: 'Enter the days' });
  });

  it('refuses out-of-range numbers', () => {
    expect(validateAppliance({ ...valid, watts: 0 }).watts).toMatch(/^Enter 1 to/);
    expect(validateAppliance({ ...valid, watts: 40_000 }).watts).toMatch(/^Enter 1 to/);
    expect(validateAppliance({ ...valid, minutesPerDay: 1500 }).minutesPerDay).toMatch(/^Enter 0 to 1\.440/);
    expect(validateAppliance({ ...valid, minutesPerUse: -1 }).minutesPerUse).toMatch(/^Enter 0 to 600/);
    expect(validateAppliance({ ...valid, usageMode: 'measured', measuredKwh: 1, measuredDays: 2.5 }).measuredDays).toBe('Enter whole days');
    expect(validateAppliance({ ...valid, usageMode: 'measured', measuredKwh: 1, measuredDays: 0 }).measuredDays).toMatch(/^Enter 1 to/);
  });

  it('refuses more kWh than the appliance can use running non-stop', () => {
    // 2.4 kW × 24 h × 1 day = 57.6 kWh.
    const errors = validateAppliance({ ...valid, usageMode: 'measured', measuredKwh: 57.7, measuredDays: 1 });
    expect(errors.measuredKwh).toMatch(/running non-stop/);
    expect(validateAppliance({ ...valid, usageMode: 'measured', measuredKwh: 57.6, measuredDays: 1 })).toEqual({});
  });
});

describe('draft ↔ appliance', () => {
  it('round-trips, trims text and zeroes the other mode', () => {
    const draft: ApplianceDraft = { ...createEmptyApplianceDraft(), name: '  Heater ', watts: 2400, usageMode: 'measured', minutesPerDay: 30, measuredKwh: 5, measuredDays: 10, note: '  ' };
    const appliance = draftToAppliance(draft, 'id-1');
    expect(appliance).toEqual({ id: 'id-1', name: 'Heater', watts: 2400, usageMode: 'measured', minutesPerDay: 0, measuredKwh: 5, measuredDays: 10, minutesPerUse: 0, plugAmps: 0, note: undefined });
    expect(draftToAppliance(applianceToDraft(example), 'ex')).toEqual(example);
    expect(draftToAppliance(applianceToDraft(minutesAppliance), 'rc')).toEqual({ ...minutesAppliance, note: undefined });
  });
});

describe('normalizeHome', () => {
  it('defaults missing or broken data', () => {
    expect(normalizeHome(undefined)).toEqual(createDefaultHome());
    expect(normalizeHome([])).toEqual(createDefaultHome());
    expect(normalizeHome({ tariffId: 'nope', customTariff: -5, appliances: 'x' })).toEqual(createDefaultHome());
  });

  it('keeps valid appliances unchanged and drops broken ones', () => {
    const home = { tariffId: 'custom', customTariff: 1520.5, appliances: [example, minutesAppliance, { id: 'x' }, { ...example, id: 'y', watts: 0 }, { ...example, id: 'z', measuredDays: 0 }, null] };
    expect(normalizeHome(home)).toEqual({ tariffId: 'custom', customTariff: 1520.5, appliances: [example, minutesAppliance] });
  });

  it('repairs bad optional fields instead of dropping the appliance', () => {
    expect(normalizeAppliance({ ...minutesAppliance, plugAmps: 7, minutesPerUse: 'a', note: '' })).toEqual({ ...minutesAppliance, note: undefined });
    expect(normalizeAppliance({ ...minutesAppliance, usageMode: 'other' })?.usageMode).toBe('minutes');
  });

  it('example matches the documented reading', () => {
    expect(example).toMatchObject({ watts: 2400, measuredKwh: 57.15, measuredDays: 352, plugAmps: 16, minutesPerUse: 10 });
    expect(EXAMPLE_APPLIANCE.usageMode).toBe('measured');
  });
});
