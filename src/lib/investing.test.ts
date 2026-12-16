import { describe, expect, it } from 'vitest';
import { HISTORY, HISTORY_START, INSTRUMENTS, INVEST_APPS, RISK_PROFILES, SCENARIOS } from '../data/investing';
import { APP_GUIDES, HISTORY_GUIDES, INSTRUMENT_GUIDES, START_GUIDES } from '../data/investGuides';
import type { Allocation, GoldPurchase, Holding, InvestPlanInputs } from '../types';
import {
  allocationOf,
  allocationTotal,
  badYearDrop,
  blendedReturn,
  cagr,
  compareProfiles,
  createDefaultInvest,
  DEFAULT_INVEST,
  entryPlan,
  growthOfTenMillion,
  growThrough,
  holdingValue,
  INSTRUMENT_IDS,
  normalizeHolding,
  normalizeInvest,
  riskScore,
  scenarioChartRows,
  simulatePortfolio,
  splitAmount,
  summarizeHoldings,
  validateCustomSplit,
  validateHolding,
  validateInvest,
} from './investing';
import { createEmptyData, normalizeData } from './storage';

const allIn = (id: keyof Allocation): Allocation => ({ moneyMarket: 0, bonds: 0, gold: 0, indexFund: 0, stocks: 0, [id]: 100 });
const plan = (overrides: Partial<InvestPlanInputs> = {}): InvestPlanInputs => ({ ...createDefaultInvest(), ...overrides });

describe('investment data', () => {
  it('every ready-made profile adds up to 100% and gets riskier from conservative to aggressive', () => {
    RISK_PROFILES.forEach((profile) => expect(allocationTotal(profile.allocation)).toBe(100));
    const [conservative, moderate, aggressive] = ['conservative', 'moderate', 'aggressive'].map((id) => RISK_PROFILES.find((p) => p.id === id)!.allocation);
    expect(riskScore(conservative)).toBeLessThan(riskScore(moderate));
    expect(riskScore(moderate)).toBeLessThan(riskScore(aggressive));
    expect(badYearDrop(conservative)).toBeLessThan(badYearDrop(aggressive));
  });

  it('each instrument returns pessimistic ≤ base ≤ optimistic, with sane ranges and existing apps', () => {
    INSTRUMENTS.forEach((instrument) => {
      expect(instrument.returns.pessimistic).toBeLessThanOrEqual(instrument.returns.base);
      expect(instrument.returns.base).toBeLessThanOrEqual(instrument.returns.optimistic);
      expect(instrument.returns.pessimistic).toBeGreaterThan(-20);
      expect(instrument.returns.optimistic).toBeLessThan(25);
      expect(instrument.risk).toBeGreaterThanOrEqual(1);
      expect(instrument.risk).toBeLessThanOrEqual(5);
      instrument.apps.forEach((app) => expect(INVEST_APPS.map((a) => a.id)).toContain(app));
    });
    expect(INSTRUMENTS.map((i) => i.id).sort()).toEqual([...INSTRUMENT_IDS].sort());
    expect(SCENARIOS.map((s) => s.id)).toEqual(['pessimistic', 'base', 'optimistic']);
  });

  it('history runs year by year without gaps and has plausible values', () => {
    const years = [HISTORY_START, ...HISTORY].map((row) => row.year);
    years.slice(1).forEach((year, index) => expect(year).toBe(years[index] + 1));
    [HISTORY_START, ...HISTORY].forEach((row) => {
      expect(row.usdIdr).toBeGreaterThan(9_000);
      expect(row.ihsg).toBeGreaterThan(3_000);
      expect(row.goldPerGram).toBeGreaterThan(400_000);
      expect(row.inflation).toBeGreaterThan(0);
      expect(row.biRate).toBeGreaterThan(0);
    });
  });

  it('guides have unique ids and content', () => {
    const guides = [...INSTRUMENT_GUIDES, ...START_GUIDES, ...APP_GUIDES, ...HISTORY_GUIDES];
    expect(new Set(guides.map((g) => g.id)).size).toBe(guides.length);
    guides.forEach((guide) => expect(guide.sections.length).toBeGreaterThan(0));
    expect(new Set(INVEST_APPS.map((a) => a.id)).size).toBe(INVEST_APPS.length);
  });
});

describe('splitAmount / allocationOf', () => {
  it('splits Rp 50 juta by the shares', () => {
    expect(splitAmount(50_000_000, { moneyMarket: 20, bonds: 30, gold: 10, indexFund: 30, stocks: 10 })).toEqual({
      moneyMarket: 10_000_000,
      bonds: 15_000_000,
      gold: 5_000_000,
      indexFund: 15_000_000,
      stocks: 5_000_000,
    });
  });

  it('uses the custom split only for the custom profile', () => {
    const custom = allIn('gold');
    expect(allocationOf({ profile: 'custom', custom })).toBe(custom);
    expect(allocationOf({ profile: 'moderate', custom })).toEqual(RISK_PROFILES.find((p) => p.id === 'moderate')!.allocation);
  });
});

describe('simulatePortfolio', () => {
  it('100% in one instrument grows at exactly its yearly return', () => {
    const instrument = INSTRUMENTS.find((i) => i.id === 'bonds')!;
    const rows = simulatePortfolio(plan({ amount: 10_000_000, years: 3, profile: 'custom', custom: allIn('bonds') }), allIn('bonds'), 'base');
    expect(rows).toHaveLength(4);
    expect(rows[0].balance).toBe(10_000_000);
    expect(rows[3].balance).toBeCloseTo(10_000_000 * (1 + instrument.returns.base / 100) ** 3, 0);
    expect(rows[3].contributed).toBe(10_000_000);
  });

  it('monthly top-ups add to what is put in; inflation lowers the value in today\'s money', () => {
    const rows = simulatePortfolio(plan({ amount: 1_000_000, monthlyTopUp: 500_000, years: 2, inflationPercent: 4 }), allIn('moneyMarket'), 'base');
    expect(rows[2].contributed).toBe(1_000_000 + 24 * 500_000);
    expect(rows[2].balance).toBeGreaterThan(rows[2].contributed);
    expect(rows[2].realBalance).toBeCloseTo(rows[2].balance / 1.04 ** 2, 0);
    expect(rows[2].byInstrument.gold).toBe(0);
  });

  it('the parts always add up to the balance', () => {
    const rows = simulatePortfolio(plan({ monthlyTopUp: 1_000_000 }), RISK_PROFILES[1].allocation, 'optimistic');
    rows.forEach((row) => expect(INSTRUMENT_IDS.reduce((sum, id) => sum + row.byInstrument[id], 0)).toBeCloseTo(row.balance, 2));
  });

  it('optimistic ends higher than base, base higher than pessimistic, for every profile', () => {
    compareProfiles(plan()).forEach((profile) => {
      const [pess, base, opt] = profile.results.map((r) => r.final.balance);
      expect(pess).toBeLessThanOrEqual(base);
      expect(base).toBeLessThanOrEqual(opt);
    });
  });

  it('chart rows hold every scenario per year', () => {
    const rows = scenarioChartRows(plan({ years: 5 }), RISK_PROFILES[0].allocation);
    expect(rows).toHaveLength(6);
    expect(rows[0]).toMatchObject({ year: 0, contributed: 50_000_000, pessimistic: 50_000_000, base: 50_000_000, optimistic: 50_000_000 });
  });

  it('blended return is the weighted average', () => {
    const half: Allocation = { moneyMarket: 50, bonds: 0, gold: 50, indexFund: 0, stocks: 0 };
    const mm = INSTRUMENTS.find((i) => i.id === 'moneyMarket')!.returns.base;
    const gold = INSTRUMENTS.find((i) => i.id === 'gold')!.returns.base;
    expect(blendedReturn(half, 'base')).toBeCloseTo((mm + gold) / 2, 6);
  });
});

describe('compareProfiles', () => {
  it('lists the three profiles, plus custom only when chosen', () => {
    expect(compareProfiles(plan()).map((p) => p.profile)).toEqual(['conservative', 'moderate', 'aggressive']);
    expect(compareProfiles(plan({ profile: 'custom', custom: allIn('gold') })).map((p) => p.profile)).toEqual([
      'conservative',
      'moderate',
      'aggressive',
      'custom',
    ]);
  });
});

describe('history helpers', () => {
  it('growThrough and cagr agree', () => {
    const values = growThrough(100, [10, 10]);
    expect(values[2]).toBeCloseTo(121, 6);
    expect(cagr(100, 121, 2)).toBeCloseTo(10, 6);
  });

  it('Rp 10 juta follows the year-end prices; cash never changes', () => {
    const rows = growthOfTenMillion();
    expect(rows[0]).toMatchObject({ year: HISTORY_START.year, cash: 10_000_000, gold: 10_000_000 });
    const last = rows[rows.length - 1];
    const lastYear = HISTORY[HISTORY.length - 1];
    expect(last.year).toBe(lastYear.year);
    expect(last.cash).toBe(10_000_000);
    expect(last.gold).toBeCloseTo((10_000_000 * lastYear.goldPerGram) / HISTORY_START.goldPerGram, 0);
    expect(last.prices).toBeGreaterThan(10_000_000);
    expect(last.deposit).toBeGreaterThan(10_000_000);
  });
});

describe('validation', () => {
  it('accepts the defaults and refuses empty, too small or broken numbers', () => {
    const numbers = { amount: 50_000_000, monthlyTopUp: 0, years: 10, inflationPercent: 3 };
    expect(validateInvest(numbers)).toEqual({});
    expect(validateInvest({ ...numbers, amount: '' }).amount).toBe('Enter the amount to invest');
    expect(validateInvest({ ...numbers, amount: 50_000 }).amount).toMatch(/^Enter Rp 100\.000 to/);
    expect(validateInvest({ ...numbers, monthlyTopUp: -1 }).monthlyTopUp).toBeDefined();
    expect(validateInvest({ ...numbers, years: 2.5 }).years).toBe('Use whole years');
    expect(validateInvest({ ...numbers, years: 0 }).years).toBe('Enter 1 to 50');
    expect(validateInvest({ ...numbers, inflationPercent: 40 }).inflationPercent).toBe('Enter 0% to 30%');
  });

  it('a custom split must add up to 100%', () => {
    expect(validateCustomSplit({ moneyMarket: 20, bonds: 20, gold: 20, indexFund: 20, stocks: 20 })).toEqual({});
    expect(validateCustomSplit({ moneyMarket: 20, bonds: 20, gold: 20, indexFund: 20, stocks: 10 }).total).toBe(
      'The shares add up to 90%; make them 100%',
    );
    expect(validateCustomSplit({ moneyMarket: '', bonds: 20, gold: 20, indexFund: 20, stocks: 20 }).moneyMarket).toBe('Enter 0 to 100');
    expect(validateCustomSplit({ moneyMarket: 120, bonds: 0, gold: 0, indexFund: 0, stocks: 0 }).moneyMarket).toBe('Enter 0% to 100%');
  });
});

describe('normalizeInvest (stored data)', () => {
  it('missing planner data gets the defaults (Rp 50 juta, 10 years, moderate)', () => {
    expect(normalizeInvest(undefined)).toEqual(DEFAULT_INVEST);
    expect(normalizeData({ finance: {} }).finance.invest).toEqual(DEFAULT_INVEST);
    expect(createEmptyData().finance.invest).toEqual(DEFAULT_INVEST);
  });

  it('keeps valid values and replaces broken ones', () => {
    const valid = plan({ amount: 20_000_000, monthlyTopUp: 500_000, years: 15, profile: 'custom', custom: allIn('indexFund') });
    expect(normalizeInvest(valid)).toEqual(valid);
    const broken = normalizeInvest({ amount: -5, years: 2.5, profile: 'yolo', inflationPercent: 'x', custom: { moneyMarket: 50, bonds: 10 } });
    expect(broken).toEqual(DEFAULT_INVEST);
  });
});

const holding = (overrides: Partial<Holding> = {}): Holding => ({
  id: 'h',
  date: '2026-11-02',
  instrument: 'moneyMarket',
  product: 'RD Pasar Uang A',
  app: 'Bareksa',
  amount: 10_000_000,
  currentValue: 0,
  valueDate: '',
  ...overrides,
});

describe('beginner guide figures (Rp 50 juta, conservative, 10 years)', () => {
  // The guide "Dari deposito ke investasi" quotes these rounded figures; keep them true.
  const juta = (value: number) => Math.round(value / 1_000_000);
  it('conservative ends ≈ 70 / 87 / 106 juta; all in a money market fund ≈ 64 / 72 / 80 juta', () => {
    const inputs = plan({ amount: 50_000_000, years: 10, profile: 'conservative' });
    const conservative = SCENARIOS.map((s) => juta(simulatePortfolio(inputs, allocationOf(inputs), s.id).at(-1)!.balance));
    expect(conservative).toEqual([70, 87, 106]);
    const deposit = SCENARIOS.map((s) => juta(simulatePortfolio(inputs, allIn('moneyMarket'), s.id).at(-1)!.balance));
    expect(deposit).toEqual([64, 72, 80]);
    expect(badYearDrop(allocationOf(inputs)) * 500_000).toBe(4_500_000);
  });
});

describe('entryPlan', () => {
  it('conservative Rp 50 juta: money market now, bonds wait, gold and index fund monthly', () => {
    const steps = entryPlan(50_000_000, allocationOf(plan({ profile: 'conservative' })));
    expect(steps.map((step) => [step.instrument, step.mode, step.amount])).toEqual([
      ['moneyMarket', 'now', 15_000_000],
      ['bonds', 'wait', 25_000_000],
      ['gold', 'monthly', 5_000_000],
      ['indexFund', 'monthly', 5_000_000],
    ]);
    const gold = steps.find((step) => step.instrument === 'gold')!;
    expect(gold.perMonth * gold.months).toBe(5_000_000);
    expect(steps.find((step) => step.instrument === 'moneyMarket')!.perMonth).toBe(15_000_000);
  });

  it('leaves out parts with a 0% share and handles Rp 0', () => {
    expect(entryPlan(50_000_000, allIn('stocks')).map((step) => step.instrument)).toEqual(['stocks']);
    expect(entryPlan(0, allIn('stocks'))).toEqual([]);
  });
});

describe('summarizeHoldings', () => {
  const conservative = plan({ amount: 50_000_000, profile: 'conservative' });

  it('nothing bought: everything still to buy, no gain %', () => {
    const summary = summarizeHoldings([], conservative);
    expect(summary.invested).toBe(0);
    expect(summary.toBuy).toBe(50_000_000);
    expect(summary.gainPercent).toBeNull();
    expect(summary.rows.every((row) => row.actualPercent === 0)).toBe(true);
  });

  it('adds up per type; value falls back to the amount; shares compare with the plan', () => {
    const summary = summarizeHoldings(
      [
        holding({ amount: 15_000_000, currentValue: 15_120_000, valueDate: '2026-12-01' }),
        holding({ id: 'b', instrument: 'indexFund', amount: 1_000_000 }),
        holding({ id: 'c', instrument: 'indexFund', amount: 1_000_000, currentValue: 880_000, valueDate: '2026-12-01' }),
      ],
      conservative,
    );
    const row = (id: string) => summary.rows.find((item) => item.instrument === id)!;
    expect(row('moneyMarket')).toMatchObject({ planned: 15_000_000, invested: 15_000_000, toBuy: 0, value: 15_120_000, targetPercent: 30 });
    expect(row('indexFund')).toMatchObject({ planned: 5_000_000, invested: 2_000_000, toBuy: 3_000_000, value: 1_880_000 });
    expect(row('bonds').toBuy).toBe(25_000_000);
    expect(summary.invested).toBe(17_000_000);
    expect(summary.value).toBe(17_000_000);
    expect(summary.gain).toBe(0);
    expect(summary.toBuy).toBe(33_000_000);
    expect(summary.overPlan).toBe(0);
    expect(summary.rows.reduce((total, item) => total + item.actualPercent, 0)).toBeCloseTo(100);
  });

  it('buying more than planned never gives a negative "still to buy"', () => {
    const summary = summarizeHoldings([holding({ amount: 60_000_000 })], conservative);
    expect(summary.rows.find((item) => item.instrument === 'moneyMarket')!.toBuy).toBe(0);
    expect(summary.overPlan).toBe(45_000_000);
    expect(summary.rows.every((item) => item.toBuy >= 0)).toBe(true);
  });

  it('counts Gold-page purchases under gold, at the buyback price when set', () => {
    const purchases: GoldPurchase[] = [{ id: 'g', date: '2026-10-01', grams: 2, pricePerGram: 2_500_000, kind: 'digital', provider: 'Tring!' }];
    const withPrice = summarizeHoldings([], conservative, { purchases, buybackPrice: 2_200_000 });
    expect(withPrice.goldPageInvested).toBe(5_000_000);
    expect(withPrice.goldPageValue).toBe(4_400_000);
    expect(withPrice.rows.find((item) => item.instrument === 'gold')).toMatchObject({ invested: 5_000_000, value: 4_400_000, toBuy: 0 });
    expect(withPrice.gain).toBe(-600_000);
    const noPrice = summarizeHoldings([], conservative, { purchases, buybackPrice: 0 });
    expect(noPrice.goldPageValue).toBe(5_000_000);
  });

  it('holdingValue uses the entered value only when above 0', () => {
    expect(holdingValue(holding({ currentValue: 0 }))).toBe(10_000_000);
    expect(holdingValue(holding({ currentValue: 9_000_000 }))).toBe(9_000_000);
  });
});

describe('validateHolding', () => {
  const today = '2026-12-16';
  const draft = { date: '2026-12-01', instrument: 'bonds' as const, product: 'ORI029', amount: 1_000_000 as number | '', currentValue: '' as number | '' };

  it('accepts a normal purchase, with or without a current value', () => {
    expect(validateHolding(draft, today)).toEqual({});
    expect(validateHolding({ ...draft, currentValue: 1_010_000 }, today)).toEqual({});
    expect(validateHolding({ ...draft, date: today }, today)).toEqual({});
  });

  it('refuses missing or broken fields', () => {
    expect(validateHolding({ ...draft, date: '' }, today).date).toBe('Pick a date');
    expect(validateHolding({ ...draft, date: '2026-12-17' }, today).date).toBe('Date cannot be in the future');
    expect(validateHolding({ ...draft, product: '   ' }, today).product).toBeDefined();
    expect(validateHolding({ ...draft, amount: '' }, today).amount).toBeDefined();
    expect(validateHolding({ ...draft, amount: 0 }, today).amount).toBeDefined();
    expect(validateHolding({ ...draft, amount: -5 }, today).amount).toBeDefined();
    expect(validateHolding({ ...draft, amount: 1e15 }, today).amount).toBeDefined();
    expect(validateHolding({ ...draft, currentValue: -1 }, today).currentValue).toBeDefined();
    expect(validateHolding({ ...draft, instrument: 'crypto' as never }, today).instrument).toBeDefined();
  });
});

describe('normalizeHolding (stored data)', () => {
  it('keeps a valid holding as is', () => {
    const valid = holding({ currentValue: 10_100_000, valueDate: '2026-12-01', note: 'Cicilan 1' });
    expect(normalizeHolding(valid)).toEqual(valid);
  });

  it('drops holdings that cannot be used and repairs optional fields', () => {
    expect(normalizeHolding(null)).toBeNull();
    expect(normalizeHolding([])).toBeNull();
    expect(normalizeHolding({ ...holding(), id: 5 })).toBeNull();
    expect(normalizeHolding({ ...holding(), date: '2026-13-40' })).toBeNull();
    expect(normalizeHolding({ ...holding(), instrument: 'crypto' })).toBeNull();
    expect(normalizeHolding({ ...holding(), amount: 0 })).toBeNull();
    expect(normalizeHolding({ ...holding(), amount: 'lots' })).toBeNull();
    const repaired = normalizeHolding({ ...holding(), product: 7, app: null, currentValue: -3, valueDate: 'yesterday', note: '' });
    expect(repaired).toMatchObject({ product: '', app: '', currentValue: 0, valueDate: '' });
    expect(repaired).not.toHaveProperty('note', '');
  });

  it('storage keeps valid holdings, drops broken ones and defaults to none', () => {
    expect(normalizeData({ finance: {} }).finance.holdings).toEqual([]);
    expect(normalizeData({ finance: { holdings: 'x' } }).finance.holdings).toEqual([]);
    expect(normalizeData({ finance: { holdings: [holding(), { id: 'bad' }] } }).finance.holdings).toEqual([holding()]);
  });
});
