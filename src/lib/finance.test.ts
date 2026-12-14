import { describe, expect, it } from 'vitest';
import { FINANCE_GUIDES, FINANCE_TOPICS } from '../data/financeGuides';
import type { GoldPurchase, SavingsSimInputs } from '../types';
import {
  budgetSplit,
  compareSavingsRates,
  DEFAULT_EMERGENCY,
  DEFAULT_SIMULATOR,
  monthsToReach,
  planEmergencyFund,
  recommendedEmergencyMonths,
  simulateSavings,
  summarizeGold,
  validateEmergency,
  validateSimulator,
} from './finance';
import { formatGold, formatPercentId, formatRupiah, formatRupiahCompact, parseMoney } from './format';
import { createEmptyData, normalizeData } from './storage';

const flat: SavingsSimInputs = { monthlyIncome: 10_000_000, savingsPercent: 10, startingBalance: 0, annualReturnPercent: 0, annualRaisePercent: 0, inflationPercent: 0, years: 2 };

describe('simulateSavings', () => {
  it('with no return, raise or inflation the balance is just the money put in', () => {
    const result = simulateSavings(flat);
    expect(result.firstMonthlySaving).toBe(1_000_000);
    expect(result.years).toHaveLength(3);
    expect(result.final).toMatchObject({ year: 2, contributed: 24_000_000, balance: 24_000_000, growth: 0, realBalance: 24_000_000 });
  });

  it('a starting balance compounds at the yearly return', () => {
    const result = simulateSavings({ ...flat, savingsPercent: 0, startingBalance: 1_000_000, annualReturnPercent: 10, years: 1 });
    expect(result.final.balance).toBeCloseTo(1_100_000, 0);
    expect(result.final.growth).toBeCloseTo(100_000, 0);
  });

  it('raises the monthly saving each year and discounts for inflation', () => {
    const result = simulateSavings({ ...flat, annualRaisePercent: 10, inflationPercent: 3 });
    expect(result.years[1].monthlySaving).toBe(1_000_000);
    expect(result.years[2].monthlySaving).toBeCloseTo(1_100_000, 6);
    expect(result.final.contributed).toBeCloseTo(12_000_000 + 13_200_000, 0);
    expect(result.final.realBalance).toBeCloseTo(result.final.balance / 1.03 ** 2, 0);
  });

  it('a positive return always ends above what was put in; a negative one below', () => {
    expect(simulateSavings({ ...flat, annualReturnPercent: 5 }).final.growth).toBeGreaterThan(0);
    expect(simulateSavings({ ...flat, annualReturnPercent: -5 }).final.growth).toBeLessThan(0);
  });

  it('saving 0% with nothing saved stays at zero', () => {
    expect(simulateSavings({ ...DEFAULT_SIMULATOR, savingsPercent: 0 }).final.balance).toBe(0);
  });
});

describe('compareSavingsRates', () => {
  it('lists the standard rates plus the current one, sorted, and doubling the rate doubles the result', () => {
    const scenarios = compareSavingsRates({ ...flat, savingsPercent: 15 });
    expect(scenarios.map((s) => s.savingsPercent)).toEqual([10, 15, 20, 30, 40, 50]);
    const ten = scenarios.find((s) => s.savingsPercent === 10)!;
    const twenty = scenarios.find((s) => s.savingsPercent === 20)!;
    expect(twenty.final.balance).toBeCloseTo(ten.final.balance * 2, 0);
  });

  it('does not repeat a rate that is already in the list', () => {
    expect(compareSavingsRates({ ...flat, savingsPercent: 20 }).map((s) => s.savingsPercent)).toEqual([10, 20, 30, 40, 50]);
  });
});

describe('budget and months to reach', () => {
  it('splits income 50/30/20', () => {
    expect(budgetSplit(10_000_000)).toEqual({ needs: 5_000_000, wants: 3_000_000, savings: 2_000_000 });
  });

  it('counts whole months, 0 when reached, null when nothing is added', () => {
    expect(monthsToReach(10_000_000, 0, 3_000_000)).toBe(4);
    expect(monthsToReach(10_000_000, 10_000_000, 0)).toBe(0);
    expect(monthsToReach(10_000_000, 1, 0)).toBeNull();
    expect(monthsToReach(10_000_000, 1, -5)).toBeNull();
  });
});

describe('emergency fund', () => {
  it('recommends 3, 6 or 12 months by situation', () => {
    const base = { isSingleIncome: false, isIrregularIncome: false, hasDependents: false };
    expect(recommendedEmergencyMonths(base)).toBe(3);
    expect(recommendedEmergencyMonths({ ...base, isSingleIncome: true })).toBe(6);
    expect(recommendedEmergencyMonths({ ...base, hasDependents: true })).toBe(6);
    expect(recommendedEmergencyMonths({ ...base, isIrregularIncome: true, isSingleIncome: true })).toBe(12);
  });

  it('plans target, progress, months to full and where to keep it', () => {
    const plan = planEmergencyFund({ ...DEFAULT_EMERGENCY, monthlyExpenses: 6_000_000, hasDependents: true, currentFund: 12_000_000, monthlyTopUp: 2_000_000 });
    expect(plan).toMatchObject({ months: 6, isCustom: false, target: 36_000_000, remaining: 24_000_000, monthsToFull: 12 });
    expect(plan.progress).toBeCloseTo(1 / 3, 6);
    expect(plan.split).toEqual({ cashAtHome: 2_800_000, bank: 6_000_000, liquidInvest: 27_200_000 });
    expect(plan.split.cashAtHome + plan.split.bank + plan.split.liquidInvest).toBe(plan.target);
  });

  it('a custom target overrides the recommendation; a full fund caps progress at 100%', () => {
    const plan = planEmergencyFund({ ...DEFAULT_EMERGENCY, monthlyExpenses: 5_000_000, targetMonths: 9, currentFund: 60_000_000 });
    expect(plan).toMatchObject({ months: 9, isCustom: true, target: 45_000_000, remaining: 0, progress: 1, monthsToFull: 0 });
  });

  it('with no expenses there is no target', () => {
    const plan = planEmergencyFund(DEFAULT_EMERGENCY);
    expect(plan).toMatchObject({ target: 0, progress: 0, monthsToFull: null, split: { cashAtHome: 0, bank: 0, liquidInvest: 0 } });
  });
});

describe('gold summary', () => {
  const purchases: GoldPurchase[] = [
    { id: 'a', date: '2026-01-01', grams: 1, pricePerGram: 2_000_000, kind: 'digital', provider: 'Pegadaian Digital' },
    { id: 'b', date: '2026-02-01', grams: 3, pricePerGram: 2_400_000, kind: 'physical', provider: 'Antam' },
  ];

  it('totals grams by kind, cost and average price', () => {
    const summary = summarizeGold(purchases, 0);
    expect(summary).toMatchObject({ totalGrams: 4, digitalGrams: 1, physicalGrams: 3, totalCost: 9_200_000, averagePrice: 2_300_000, value: null, gain: null, gainPercent: null });
  });

  it('values the gold at the buyback price', () => {
    const summary = summarizeGold(purchases, 2_200_000);
    expect(summary.value).toBe(8_800_000);
    expect(summary.gain).toBe(-400_000);
    expect(summary.gainPercent).toBeCloseTo((-400_000 / 9_200_000) * 100, 6);
  });

  it('handles no purchases', () => {
    expect(summarizeGold([], 2_000_000)).toMatchObject({ totalGrams: 0, averagePrice: 0, value: 0, gain: 0, gainPercent: null });
  });
});

describe('validation', () => {
  it('accepts the defaults', () => {
    expect(validateSimulator(DEFAULT_SIMULATOR)).toEqual({});
    expect(validateEmergency(DEFAULT_EMERGENCY)).toEqual({});
  });

  it('rejects empty, zero income, out-of-range and fractional years', () => {
    const errors = validateSimulator({ ...DEFAULT_SIMULATOR, monthlyIncome: 0, savingsPercent: 120, startingBalance: '', annualReturnPercent: 50, inflationPercent: -1, years: 2.5 });
    expect(Object.keys(errors).sort()).toEqual(['annualReturnPercent', 'inflationPercent', 'monthlyIncome', 'savingsPercent', 'startingBalance', 'years']);
    expect(errors.monthlyIncome).toBe('Enter your monthly income');
    expect(errors.savingsPercent).toBe('Enter 0% to 100%');
    expect(errors.years).toBe('Use whole years');
    expect(validateSimulator({ ...DEFAULT_SIMULATOR, years: 0 }).years).toBe('Enter 1 to 50');
  });

  it('rejects empty emergency amounts', () => {
    expect(Object.keys(validateEmergency({ ...DEFAULT_EMERGENCY, monthlyExpenses: '', currentFund: '', monthlyTopUp: '' })).sort()).toEqual([
      'currentFund',
      'monthlyExpenses',
      'monthlyTopUp',
    ]);
  });
});

describe('money formatting', () => {
  it('uses Indonesian separators', () => {
    expect(formatRupiah(1_250_000)).toBe('Rp 1.250.000');
    expect(formatRupiah(-50_000.4)).toBe('−Rp 50.000');
    expect(formatPercentId(4.5)).toBe('4,5%');
    expect(formatGold(2.5)).toBe('2,5 g');
    expect(formatRupiahCompact(1_200_000)).toMatch(/^Rp 1,2\s?jt$/);
  });

  it('parses typed amounts, ignoring dots and letters', () => {
    expect(parseMoney('10.000.000')).toBe(10_000_000);
    expect(parseMoney('Rp 2500')).toBe(2500);
    expect(parseMoney('')).toBe('');
    expect(parseMoney('abc')).toBe('');
  });
});

describe('finance in stored data', () => {
  it('older data without finance gets the defaults', () => {
    const { finance: _finance, ...old } = createEmptyData();
    expect(normalizeData(old).finance).toEqual(createEmptyData().finance);
  });

  it('drops invalid gold purchases and resets out-of-range inputs', () => {
    const data = normalizeData({
      finance: {
        simulator: { ...DEFAULT_SIMULATOR, savingsPercent: 500, years: 3.5, monthlyIncome: 'x' },
        emergency: { ...DEFAULT_EMERGENCY, targetMonths: 99, isSingleIncome: 'yes' },
        goldPurchases: [
          { id: 'ok', date: '2026-01-01', grams: 1, pricePerGram: 2_000_000, kind: 'physical', provider: 'Antam' },
          { id: 'no-grams', date: '2026-01-01', grams: 0, pricePerGram: 2_000_000, kind: 'digital', provider: '' },
          { id: 'bad-date', date: 'yesterday', grams: 1, pricePerGram: 2_000_000, kind: 'digital', provider: '' },
          { id: 'odd-kind', date: '2026-01-02', grams: 0.5, pricePerGram: 2_000_000, kind: 'jewelry' },
        ],
        goldBuybackPrice: -1,
        goldPriceDate: 'nope',
      },
    });
    expect(data.finance.simulator).toMatchObject({ savingsPercent: DEFAULT_SIMULATOR.savingsPercent, years: DEFAULT_SIMULATOR.years, monthlyIncome: DEFAULT_SIMULATOR.monthlyIncome });
    expect(data.finance.emergency).toMatchObject({ targetMonths: 0, isSingleIncome: false });
    expect(data.finance.goldPurchases.map((p) => [p.id, p.kind, p.provider])).toEqual([
      ['ok', 'physical', 'Antam'],
      ['odd-kind', 'digital', ''],
    ]);
    expect(data.finance.goldBuybackPrice).toBe(0);
    expect(data.finance.goldPriceDate).toBe('');
  });
});

describe('finance guides', () => {
  it('every topic points at existing guides and every guide is in a topic', () => {
    const ids = new Set(FINANCE_GUIDES.map((g) => g.id));
    expect(ids.size).toBe(FINANCE_GUIDES.length);
    const inTopics = new Set(FINANCE_TOPICS.flatMap((t) => t.guideIds));
    inTopics.forEach((id) => expect(ids.has(id)).toBe(true));
    ids.forEach((id) => expect(inTopics.has(id)).toBe(true));
  });

  it('every table row has as many cells as columns', () => {
    FINANCE_GUIDES.flatMap((g) => g.sections).forEach((section) => {
      section.table?.rows.forEach((row) => expect(row).toHaveLength(section.table!.columns.length));
    });
  });
});
