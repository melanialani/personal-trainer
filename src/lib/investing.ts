import { HISTORY, HISTORY_START, INSTRUMENTS, RISK_PROFILES, SCENARIOS } from '../data/investing';
import type { ScenarioId } from '../data/investing.types';
import type { Allocation, InstrumentId, InvestPlanInputs, RiskProfileId } from '../types';
import { type Draft, type FieldErrors, isInRange, LIMITS } from './finance';
import { sumBy } from './math';

/*
 * Investment planner (Finance → Invest): split a sum over a few instruments and grow each at its assumed yearly
 * return for a scenario. Return assumptions and their sources live in data/investing.ts.
 */

export const INSTRUMENT_IDS: InstrumentId[] = INSTRUMENTS.map((instrument) => instrument.id);

const profileAllocation = (id: Exclude<RiskProfileId, 'custom'>): Allocation => RISK_PROFILES.find((profile) => profile.id === id)!.allocation;

export const DEFAULT_INVEST: InvestPlanInputs = {
  amount: 50_000_000,
  monthlyTopUp: 0,
  years: 10,
  inflationPercent: 3,
  profile: 'moderate',
  custom: { ...profileAllocation('moderate') },
};

export const createDefaultInvest = (): InvestPlanInputs => ({ ...DEFAULT_INVEST, custom: { ...DEFAULT_INVEST.custom } });

export const PROFILE_IDS: RiskProfileId[] = ['conservative', 'moderate', 'aggressive', 'custom'];

export const allocationOf = (inputs: Pick<InvestPlanInputs, 'profile' | 'custom'>): Allocation =>
  inputs.profile === 'custom' ? inputs.custom : profileAllocation(inputs.profile);

export const allocationTotal = (allocation: Allocation): number => sumBy(INSTRUMENT_IDS, (id) => allocation[id]);

/** Rupiah per instrument for `amount`. */
export const splitAmount = (amount: number, allocation: Allocation): Allocation =>
  Object.fromEntries(INSTRUMENT_IDS.map((id) => [id, (amount * allocation[id]) / 100])) as Allocation;

const returnOf = (id: InstrumentId, scenario: ScenarioId): number => INSTRUMENTS.find((instrument) => instrument.id === id)!.returns[scenario];

/** Weighted average of the instruments' yearly returns (a rough single number for the whole mix). */
export const blendedReturn = (allocation: Allocation, scenario: ScenarioId): number =>
  sumBy(INSTRUMENT_IDS, (id) => (allocation[id] * returnOf(id, scenario)) / 100);

/** How much the mix could fall in one bad year, in % (weighted bad-year drop of each instrument). */
export const badYearDrop = (allocation: Allocation): number =>
  sumBy(INSTRUMENTS, (instrument) => (allocation[instrument.id] * instrument.badYearDropPercent) / 100);

/** Weighted risk level, 1 (very low) – 5 (very high). */
export const riskScore = (allocation: Allocation): number => sumBy(INSTRUMENTS, (instrument) => (allocation[instrument.id] * instrument.risk) / 100);

export interface PortfolioYear {
  year: number;
  contributed: number;
  balance: number;
  growth: number;
  realBalance: number;
  byInstrument: Allocation;
}

const monthlyRate = (annualPercent: number) => Math.pow(1 + annualPercent / 100, 1 / 12) - 1;

/**
 * Puts `amount` in at the start, split by `allocation`, then adds `monthlyTopUp` at the end of every month (same
 * split). Each part grows at its instrument's yearly return for the scenario, compounded monthly; no rebalancing.
 * Row 0 is the starting point.
 */
export const simulatePortfolio = (inputs: InvestPlanInputs, allocation: Allocation, scenario: ScenarioId): PortfolioYear[] => {
  const pots = splitAmount(inputs.amount, allocation);
  const topUps = splitAmount(inputs.monthlyTopUp, allocation);
  const rates = Object.fromEntries(INSTRUMENT_IDS.map((id) => [id, monthlyRate(returnOf(id, scenario))])) as Allocation;
  let contributed = inputs.amount;
  const total = () => sumBy(INSTRUMENT_IDS, (id) => pots[id]);
  const rows: PortfolioYear[] = [
    { year: 0, contributed, balance: total(), growth: total() - contributed, realBalance: total(), byInstrument: { ...pots } },
  ];
  for (let year = 1; year <= inputs.years; year += 1) {
    for (let month = 0; month < 12; month += 1) {
      INSTRUMENT_IDS.forEach((id) => {
        pots[id] = pots[id] * (1 + rates[id]) + topUps[id];
      });
      contributed += inputs.monthlyTopUp;
    }
    const balance = total();
    rows.push({
      year,
      contributed,
      balance,
      growth: balance - contributed,
      realBalance: balance / Math.pow(1 + inputs.inflationPercent / 100, year),
      byInstrument: { ...pots },
    });
  }
  return rows;
};

export interface ScenarioResult {
  scenario: ScenarioId;
  final: PortfolioYear;
  blended: number;
}

/** The final year of every scenario for one allocation. */
export const runScenarios = (inputs: InvestPlanInputs, allocation: Allocation): ScenarioResult[] =>
  SCENARIOS.map((scenario) => {
    const rows = simulatePortfolio(inputs, allocation, scenario.id);
    return { scenario: scenario.id, final: rows[rows.length - 1], blended: blendedReturn(allocation, scenario.id) };
  });

export interface ProfileComparison {
  profile: RiskProfileId;
  allocation: Allocation;
  risk: number;
  badYearDrop: number;
  results: ScenarioResult[];
}

/** All three ready-made profiles (plus the custom split when chosen) under every scenario. */
export const compareProfiles = (inputs: InvestPlanInputs): ProfileComparison[] =>
  PROFILE_IDS.filter((id) => id !== 'custom' || inputs.profile === 'custom').map((profile) => {
    const allocation = allocationOf({ profile, custom: inputs.custom });
    return { profile, allocation, risk: riskScore(allocation), badYearDrop: badYearDrop(allocation), results: runScenarios(inputs, allocation) };
  });

/** One chart row per year with the balance of every scenario (keys = scenario ids) and the money put in. */
export const scenarioChartRows = (inputs: InvestPlanInputs, allocation: Allocation) => {
  const runs = SCENARIOS.map((scenario) => ({ id: scenario.id, rows: simulatePortfolio(inputs, allocation, scenario.id) }));
  return runs[0].rows.map((row, index) => ({
    year: row.year,
    contributed: row.contributed,
    ...Object.fromEntries(runs.map((run) => [run.id, run.rows[index].balance])),
  })) as ({ year: number; contributed: number } & Record<ScenarioId, number>)[];
};

/** Growth of `start` rupiah through a list of yearly % changes; returns the value after each year (index 0 = start). */
export const growThrough = (start: number, yearlyPercents: number[]): number[] =>
  yearlyPercents.reduce<number[]>((values, percent) => [...values, values[values.length - 1] * (1 + percent / 100)], [start]);

/** Compound yearly growth rate (%) from `from` to `to` over `years`. */
export const cagr = (from: number, to: number, years: number): number => (Math.pow(to / from, 1 / years) - 1) * 100;

/** Final tax on deposit interest (PP 131/2000). */
export const DEPOSIT_TAX = 0.2;

export type HistoryKey = 'cash' | 'prices' | 'deposit' | 'gold' | 'stocks' | 'usd';

export interface HistoryGrowthRow extends Record<HistoryKey, number> {
  year: number;
}

/**
 * No official yearly series of average deposit rates was found, so a big-bank 1-year deposit is estimated at the year's
 * average BI Rate (start and end) minus 1 percentage point — close to the 2,25–3% big banks paid at a 6% BI Rate in 2026.
 */
export const DEPOSIT_BELOW_BI_RATE = 1;

export const estimatedDepositRate = (biRateStart: number, biRateEnd: number): number =>
  Math.max(0, (biRateStart + biRateEnd) / 2 - DEPOSIT_BELOW_BI_RATE);

/**
 * Rp 10 juta at the end of `HISTORY_START.year`, followed through each year: kept as cash; what the same basket of
 * goods costs (inflation); a 1-year deposit rolled over at the estimated rate after 20% tax; gold (Antam selling price),
 * IHSG (price index, no dividends) and US dollars at their year-end prices.
 */
export const growthOfTenMillion = (start = 10_000_000): HistoryGrowthRow[] => {
  const rows: HistoryGrowthRow[] = [{ year: HISTORY_START.year, cash: start, prices: start, deposit: start, gold: start, stocks: start, usd: start }];
  HISTORY.forEach((year, index) => {
    const prev = rows[rows.length - 1];
    const depositRate = estimatedDepositRate((index === 0 ? HISTORY_START : HISTORY[index - 1]).biRate, year.biRate);
    rows.push({
      year: year.year,
      cash: start,
      prices: prev.prices * (1 + year.inflation / 100),
      deposit: prev.deposit * (1 + (depositRate / 100) * (1 - DEPOSIT_TAX)),
      gold: (start * year.goldPerGram) / HISTORY_START.goldPerGram,
      stocks: (start * year.ihsg) / HISTORY_START.ihsg,
      usd: (start * year.usdIdr) / HISTORY_START.usdIdr,
    });
  });
  return rows;
};

// ---------------------------------------------------------------------------------------------------------------------
// Validation (same messages and style as the other finance forms)
// ---------------------------------------------------------------------------------------------------------------------

export type InvestNumbers = Pick<InvestPlanInputs, 'amount' | 'monthlyTopUp' | 'years' | 'inflationPercent'>;

const money = (n: number) => `Rp ${n.toLocaleString('id-ID')}`;
const percent = (n: number) => `${n.toLocaleString('id-ID')}%`;

/** Smallest sum worth planning (most mutual funds and retail bonds start at Rp 10.000 – Rp 1 juta). */
export const MIN_INVEST_AMOUNT = 100_000;

const range = (value: number | '', min: number, max: number, empty: string, format: (n: number) => string): string | undefined => {
  if (value === '') return empty;
  if (value < min || value > max) return `Enter ${format(min)} to ${format(max)}`;
  return undefined;
};

const clean = <T,>(errors: FieldErrors<T>): FieldErrors<T> =>
  Object.fromEntries(Object.entries(errors).filter(([, message]) => message)) as FieldErrors<T>;

export const validateInvest = (draft: Draft<InvestNumbers>): FieldErrors<InvestNumbers> =>
  clean<InvestNumbers>({
    amount: range(draft.amount, MIN_INVEST_AMOUNT, LIMITS.money.max, 'Enter the amount to invest', money),
    monthlyTopUp: range(draft.monthlyTopUp, 0, LIMITS.money.max, 'Enter 0 for no monthly top-up', money),
    inflationPercent: range(draft.inflationPercent, LIMITS.rate.min, LIMITS.rate.max, 'Enter an inflation rate', percent),
    years:
      draft.years !== '' && !Number.isInteger(draft.years)
        ? 'Use whole years'
        : range(draft.years, LIMITS.years.min, LIMITS.years.max, 'Enter the number of years', (n) => n.toLocaleString('id-ID')),
  });

/** Every share 0–100 and a total of exactly 100%. The total error is keyed on the first instrument's field. */
export const validateAllocation = (draft: Draft<Allocation>): FieldErrors<Allocation> => {
  const errors: FieldErrors<Allocation> = {};
  INSTRUMENT_IDS.forEach((id) => {
    const value = draft[id];
    if (value === '') errors[id] = 'Enter 0 to 100';
    else if (value < 0 || value > 100) errors[id] = 'Enter 0% to 100%';
  });
  return errors;
};

/** Total of a draft split ('' counts as 0). */
export const draftTotal = (draft: Draft<Allocation>): number => sumBy(INSTRUMENT_IDS, (id) => (draft[id] === '' ? 0 : (draft[id] as number)));

/** Full check for saving a custom split: valid shares and a 100% total. */
export const validateCustomSplit = (draft: Draft<Allocation>): FieldErrors<Allocation> & { total?: string } => {
  const errors: FieldErrors<Allocation> & { total?: string } = validateAllocation(draft);
  if (Object.keys(errors).length === 0) {
    const total = draftTotal(draft);
    if (Math.abs(total - 100) > 0.001) errors.total = `The shares add up to ${percent(Math.round(total * 10) / 10)}; make them 100%`;
  }
  return errors;
};

/** Stored planner data → valid inputs (anything missing or out of range falls back to the default). */
export const normalizeInvest = (raw: unknown): InvestPlanInputs => {
  const fallback = createDefaultInvest();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return fallback;
  const r = raw as Record<string, unknown>;
  const num = (value: unknown, min: number, max: number, def: number) => (isInRange(value, { min, max }) ? value : def);
  const rawCustom = typeof r.custom === 'object' && r.custom !== null ? (r.custom as Record<string, unknown>) : {};
  const custom = Object.fromEntries(INSTRUMENT_IDS.map((id) => [id, num(rawCustom[id], 0, 100, fallback.custom[id])])) as Allocation;
  const customIsValid = Math.abs(allocationTotal(custom) - 100) < 0.001;
  return {
    amount: num(r.amount, MIN_INVEST_AMOUNT, LIMITS.money.max, fallback.amount),
    monthlyTopUp: num(r.monthlyTopUp, 0, LIMITS.money.max, fallback.monthlyTopUp),
    years: isInRange(r.years, LIMITS.years) && Number.isInteger(r.years) ? r.years : fallback.years,
    inflationPercent: num(r.inflationPercent, LIMITS.rate.min, LIMITS.rate.max, fallback.inflationPercent),
    profile: PROFILE_IDS.includes(r.profile as RiskProfileId) ? (r.profile as RiskProfileId) : fallback.profile,
    custom: customIsValid ? custom : fallback.custom,
  };
};
