import type { EmergencyFundInputs, FinanceState, GoldPurchase, SavingsSimInputs } from '../types';
import { createDefaultInvest } from './investing';
import { roundTo, sumBy } from './math';

/*
 * Finance calculations (Savings simulator, Emergency fund, Gold). Plain compound-interest math; the default rates are
 * rough assumptions for Indonesia that the user can change (see data/financeGuides.ts for the reasoning).
 */

export const DEFAULT_SIMULATOR: SavingsSimInputs = {
  monthlyIncome: 10_000_000,
  savingsPercent: 20,
  startingBalance: 0,
  annualReturnPercent: 4.5,
  annualRaisePercent: 5,
  inflationPercent: 3,
  years: 10,
};

export const DEFAULT_EMERGENCY: EmergencyFundInputs = {
  monthlyExpenses: 0,
  isSingleIncome: false,
  isIrregularIncome: false,
  hasDependents: false,
  targetMonths: 0,
  currentFund: 0,
  monthlyTopUp: 0,
};

export const createDefaultFinance = (): FinanceState => ({
  simulator: { ...DEFAULT_SIMULATOR },
  emergency: { ...DEFAULT_EMERGENCY },
  invest: createDefaultInvest(),
  holdings: [],
  goldPurchases: [],
  goldBuybackPrice: 0,
  goldPriceDate: '',
});

/** Allowed ranges; inputs outside them are refused (UI) or reset to the default (stored data). */
export const LIMITS = {
  money: { min: 0, max: 100_000_000_000 },
  percent: { min: 0, max: 100 },
  annualReturn: { min: -20, max: 30 },
  rate: { min: 0, max: 30 },
  years: { min: 1, max: 50 },
  targetMonths: { min: 0, max: 24 },
  grams: { min: 0.001, max: 100_000 },
  goldPrice: { min: 1_000, max: 100_000_000 },
} as const;

export const isInRange = (value: unknown, range: { min: number; max: number }): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= range.min && value <= range.max;

/** Return presets (yearly, after tax and fees). Rough ranges, not quotes; the guide explains them. */
export const RETURN_PRESETS: { id: string; label: string; percent: number }[] = [
  { id: 'cash', label: 'Cash at home', percent: 0 },
  { id: 'savings', label: 'Bank savings', percent: 0.5 },
  { id: 'deposit', label: 'Time deposit', percent: 3 },
  { id: 'money-market', label: 'Money market fund', percent: 4.5 },
  { id: 'bonds', label: 'Retail gov. bonds', percent: 5.5 },
  { id: 'gold', label: 'Gold (long term)', percent: 7 },
];

export const SAVINGS_RATE_SCENARIOS = [10, 20, 30, 40, 50];

export interface SimYear {
  year: number;
  /** What is saved each month during this year. */
  monthlySaving: number;
  /** All money put in so far (starting balance + savings). */
  contributed: number;
  balance: number;
  /** Growth from returns so far. */
  growth: number;
  /** The balance in today's money (after inflation). */
  realBalance: number;
}

export interface SimResult {
  years: SimYear[];
  final: SimYear;
  firstMonthlySaving: number;
}

const monthlyRate = (annualPercent: number) => Math.pow(1 + annualPercent / 100, 1 / 12) - 1;

/**
 * Saves `savingsPercent` of the income at the end of every month; the balance grows by the yearly return
 * (compounded monthly). The income rises by `annualRaisePercent` each year. Row 0 is the starting point.
 */
export const simulateSavings = (inputs: SavingsSimInputs): SimResult => {
  const rate = monthlyRate(inputs.annualReturnPercent);
  const firstMonthlySaving = (inputs.monthlyIncome * inputs.savingsPercent) / 100;
  let balance = inputs.startingBalance;
  let contributed = inputs.startingBalance;
  const years: SimYear[] = [
    { year: 0, monthlySaving: 0, contributed, balance, growth: 0, realBalance: balance },
  ];
  for (let year = 1; year <= inputs.years; year += 1) {
    const monthlySaving = firstMonthlySaving * Math.pow(1 + inputs.annualRaisePercent / 100, year - 1);
    for (let month = 0; month < 12; month += 1) {
      balance = balance * (1 + rate) + monthlySaving;
      contributed += monthlySaving;
    }
    years.push({
      year,
      monthlySaving,
      contributed,
      balance,
      growth: balance - contributed,
      realBalance: balance / Math.pow(1 + inputs.inflationPercent / 100, year),
    });
  }
  return { years, final: years[years.length - 1], firstMonthlySaving };
};

export interface RateScenario {
  savingsPercent: number;
  monthlySaving: number;
  final: SimYear;
}

/** The same simulation for several savings rates ("save 10%, 20%, 30% … of the income"). */
export const compareSavingsRates = (inputs: SavingsSimInputs, rates = SAVINGS_RATE_SCENARIOS): RateScenario[] => {
  const all = [...new Set([...rates, inputs.savingsPercent])].sort((a, b) => a - b);
  return all.map((savingsPercent) => {
    const result = simulateSavings({ ...inputs, savingsPercent });
    return { savingsPercent, monthlySaving: result.firstMonthlySaving, final: result.final };
  });
};

/** 50/30/20 rule: needs, wants, savings & debt payments. */
export const budgetSplit = (monthlyIncome: number) => ({
  needs: monthlyIncome * 0.5,
  wants: monthlyIncome * 0.3,
  savings: monthlyIncome * 0.2,
});

/** Months until `target` is reached by adding `perMonth` (no returns); 0 when already there, null when never. */
export const monthsToReach = (target: number, current: number, perMonth: number): number | null => {
  if (current >= target) return 0;
  if (perMonth <= 0) return null;
  return Math.ceil((target - current) / perMonth);
};

/**
 * Recommended emergency fund in months of expenses: irregular income 12; one income or dependents 6;
 * otherwise (two steady incomes, no dependents) 3.
 */
export const recommendedEmergencyMonths = (inputs: Pick<EmergencyFundInputs, 'isSingleIncome' | 'isIrregularIncome' | 'hasDependents'>): number => {
  if (inputs.isIrregularIncome) return 12;
  if (inputs.isSingleIncome || inputs.hasDependents) return 6;
  return 3;
};

export interface EmergencyPlan {
  months: number;
  isCustom: boolean;
  target: number;
  remaining: number;
  /** 0–1 */
  progress: number;
  monthsToFull: number | null;
  /** Where to keep it: a little cash at home, one month in a savings account, the rest in a money market fund / deposit. */
  split: { cashAtHome: number; bank: number; liquidInvest: number };
}

/** Two weeks of expenses as cash at home, rounded to Rp 50.000. */
const CASH_AT_HOME_DAYS = 14;

export const planEmergencyFund = (inputs: EmergencyFundInputs): EmergencyPlan => {
  const isCustom = inputs.targetMonths > 0;
  const months = isCustom ? inputs.targetMonths : recommendedEmergencyMonths(inputs);
  const target = inputs.monthlyExpenses * months;
  const cashAtHome = Math.min(target, roundTo((inputs.monthlyExpenses * CASH_AT_HOME_DAYS) / 30, 50_000));
  const bank = Math.min(target - cashAtHome, inputs.monthlyExpenses);
  return {
    months,
    isCustom,
    target,
    remaining: Math.max(0, target - inputs.currentFund),
    progress: target > 0 ? Math.min(1, inputs.currentFund / target) : 0,
    monthsToFull: target > 0 ? monthsToReach(target, inputs.currentFund, inputs.monthlyTopUp) : null,
    split: { cashAtHome, bank, liquidInvest: Math.max(0, target - cashAtHome - bank) },
  };
};

export interface GoldSummary {
  totalGrams: number;
  digitalGrams: number;
  physicalGrams: number;
  totalCost: number;
  /** Average price paid per gram; 0 with no purchases. */
  averagePrice: number;
  /** Value at the entered buyback price; null when no price is set. */
  value: number | null;
  gain: number | null;
  gainPercent: number | null;
}

export const purchaseCost = (purchase: GoldPurchase): number => purchase.grams * purchase.pricePerGram;

export const summarizeGold = (purchases: GoldPurchase[], buybackPrice: number): GoldSummary => {
  const totalGrams = sumBy(purchases, (p) => p.grams);
  const totalCost = sumBy(purchases, purchaseCost);
  const value = buybackPrice > 0 ? totalGrams * buybackPrice : null;
  const gain = value === null ? null : value - totalCost;
  return {
    totalGrams,
    digitalGrams: sumBy(purchases.filter((p) => p.kind === 'digital'), (p) => p.grams),
    physicalGrams: sumBy(purchases.filter((p) => p.kind === 'physical'), (p) => p.grams),
    totalCost,
    averagePrice: totalGrams > 0 ? totalCost / totalGrams : 0,
    value,
    gain,
    gainPercent: gain === null || totalCost === 0 ? null : (gain / totalCost) * 100,
  };
};

/** Digital gold worth printing as a bar (common smallest print sizes start around 1–5 g; 5–10 g keeps fees low). */
export const PRINT_SUGGEST_GRAMS = 5;

/** A form draft: number fields may be '' while the user is typing. */
export type Draft<T> = { [K in keyof T]: T[K] extends number ? number | '' : T[K] };
export type FieldErrors<T> = Partial<Record<keyof T, string>>;

const checkNumber = (value: number | '', range: { min: number; max: number }, emptyMessage: string, format: (n: number) => string): string | undefined => {
  if (value === '') return emptyMessage;
  if (value < range.min || value > range.max) return `Enter ${format(range.min)} to ${format(range.max)}`;
  return undefined;
};

const plain = (n: number) => n.toLocaleString('id-ID');
const percent = (n: number) => `${n.toLocaleString('id-ID')}%`;
const money = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;

const withoutEmpty = <T>(errors: FieldErrors<T>): FieldErrors<T> =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors<T>;

export const validateSimulator = (draft: Draft<SavingsSimInputs>): FieldErrors<SavingsSimInputs> =>
  withoutEmpty<SavingsSimInputs>({
    monthlyIncome:
      draft.monthlyIncome === 0 ? 'Enter your monthly income' : checkNumber(draft.monthlyIncome, LIMITS.money, 'Enter your monthly income', money),
    savingsPercent: checkNumber(draft.savingsPercent, LIMITS.percent, 'Enter a percentage', percent),
    startingBalance: checkNumber(draft.startingBalance, LIMITS.money, 'Enter 0 if you have none yet', money),
    annualReturnPercent: checkNumber(draft.annualReturnPercent, LIMITS.annualReturn, 'Enter a yearly return', percent),
    annualRaisePercent: checkNumber(draft.annualRaisePercent, LIMITS.rate, 'Enter 0 for no raise', percent),
    inflationPercent: checkNumber(draft.inflationPercent, LIMITS.rate, 'Enter an inflation rate', percent),
    years:
      draft.years !== '' && !Number.isInteger(draft.years) ? 'Use whole years' : checkNumber(draft.years, LIMITS.years, 'Enter the number of years', plain),
  });

export const validateEmergency = (draft: Draft<EmergencyFundInputs>): FieldErrors<EmergencyFundInputs> =>
  withoutEmpty<EmergencyFundInputs>({
    monthlyExpenses: checkNumber(draft.monthlyExpenses, LIMITS.money, 'Enter your monthly expenses', money),
    currentFund: checkNumber(draft.currentFund, LIMITS.money, 'Enter 0 if you have none yet', money),
    monthlyTopUp: checkNumber(draft.monthlyTopUp, LIMITS.money, 'Enter 0 if you cannot add yet', money),
  });
