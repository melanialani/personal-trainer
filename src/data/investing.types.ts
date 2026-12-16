import type { Allocation, InstrumentId } from '../types';

export type ScenarioId = 'pessimistic' | 'base' | 'optimistic';

export interface Scenario {
  id: ScenarioId;
  label: string;
  description: string;
}

export interface Instrument {
  id: InstrumentId;
  name: string;
  /** Short name for legends. */
  short: string;
  /** 1 (very low) – 5 (very high). */
  risk: number;
  /** Assumed yearly return 2027–2036 after typical fees and tax, in %, per scenario. */
  returns: Record<ScenarioId, number>;
  /** A drop seen in a bad year in the past, in % (positive number). */
  badYearDropPercent: number;
  /** App ids (INVEST_APPS) that sell it — examples, not recommendations. */
  apps: string[];
  /** How to put money in: all now, spread over `months`, or wait for an offer (retail bonds). Text in Indonesian. */
  entry: { mode: 'now' | 'monthly' | 'wait'; months: number; how: string; why: string };
}

export interface RiskProfile {
  id: 'conservative' | 'moderate' | 'aggressive';
  label: string;
  who: string;
  horizon: string;
  allocation: Allocation;
}

/** One year of Indonesian market history (values at year end unless noted). */
export interface HistoryYear {
  year: number;
  /** CPI inflation December year-on-year, %. */
  inflation: number;
  /** BI Rate at year end, %. */
  biRate: number;
  /** USD/IDR (JISDOR) at year end. */
  usdIdr: number;
  /** IHSG (Jakarta Composite) close. */
  ihsg: number;
  /** Antam gold price per gram (selling price), rupiah, around year end. */
  goldPerGram: number;
  /** Short note on what happened. */
  note: string;
}

export interface InvestApp {
  id: string;
  name: string;
  /** Short name for tight spots (the planner's "Buy via" column). */
  short: string;
  company: string;
  /** What OJK license(s) it works under. */
  license: string;
  products: string[];
  /** Where your money sits / which bank holds it. */
  banks: string;
  fees: string;
  minimum: string;
  goodFor: string;
  watchOut: string;
}
