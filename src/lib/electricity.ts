import { DEFAULT_TARIFF_ID, EXAMPLE_APPLIANCE, MAINS_VOLTAGE, PLUG_RATINGS, SAFE_LOAD_SHARE, TARIFFS } from '../data/electricity';
import type { Appliance, HomeState, TariffId, UsageMode } from '../types';
import { sumBy } from './math';

/*
 * Electricity cost per appliance (Home → Electricity). cost = kWh × rupiah per kWh; kWh = watts ÷ 1000 × hours.
 * Measured use (smart plug) is spread over the days it covers. A month is 365 ÷ 12 days.
 */

export const DAYS_PER_MONTH = 365 / 12;
const MINUTES_PER_DAY = 24 * 60;

export const ELECTRICITY_LIMITS = {
  watts: { min: 1, max: 30_000 },
  minutesPerDay: { min: 0, max: MINUTES_PER_DAY },
  measuredKwh: { min: 0, max: 1_000_000 },
  measuredDays: { min: 1, max: 3_660 },
  minutesPerUse: { min: 0, max: 600 },
  customTariff: { min: 1, max: 100_000 },
} as const;

const inRange = (value: unknown, range: { min: number; max: number }): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= range.min && value <= range.max;

export const createDefaultHome = (): HomeState => ({ tariffId: DEFAULT_TARIFF_ID, customTariff: 0, appliances: [] });

/** Rupiah per kWh for the chosen tariff; 0 when 'custom' has no rate yet. */
export const tariffPrice = (home: Pick<HomeState, 'tariffId' | 'customTariff'>): number =>
  home.tariffId === 'custom' ? home.customTariff : (TARIFFS.find((tariff) => tariff.id === home.tariffId)?.pricePerKwh ?? 0);

/** kWh used per day on average. */
export const kwhPerDay = (appliance: Appliance): number =>
  appliance.usageMode === 'measured'
    ? appliance.measuredDays > 0
      ? appliance.measuredKwh / appliance.measuredDays
      : 0
    : (appliance.watts / 1000) * (appliance.minutesPerDay / 60);

/** Minutes a day the appliance would run at full power to use that much (for measured use: a sanity check). */
export const fullPowerMinutesPerDay = (appliance: Appliance): number =>
  appliance.watts > 0 ? (kwhPerDay(appliance) / (appliance.watts / 1000)) * 60 : 0;

export interface ApplianceCost {
  kwhPerDay: number;
  kwhPerMonth: number;
  perDay: number;
  perMonth: number;
  perYear: number;
  /** Cost of one use (minutesPerUse at full power); null when no use length is set. */
  perUse: number | null;
  minutesPerDay: number;
}

export const applianceCost = (appliance: Appliance, pricePerKwh: number): ApplianceCost => {
  const daily = kwhPerDay(appliance);
  return {
    kwhPerDay: daily,
    kwhPerMonth: daily * DAYS_PER_MONTH,
    perDay: daily * pricePerKwh,
    perMonth: daily * DAYS_PER_MONTH * pricePerKwh,
    perYear: daily * 365 * pricePerKwh,
    perUse: appliance.minutesPerUse > 0 ? (appliance.watts / 1000) * (appliance.minutesPerUse / 60) * pricePerKwh : null,
    minutesPerDay: fullPowerMinutesPerDay(appliance),
  };
};

export interface HomeTotals {
  kwhPerMonth: number;
  perDay: number;
  perMonth: number;
  perYear: number;
}

export const homeTotals = (appliances: Appliance[], pricePerKwh: number): HomeTotals => {
  const costs = appliances.map((appliance) => applianceCost(appliance, pricePerKwh));
  return {
    kwhPerMonth: sumBy(costs, (cost) => cost.kwhPerMonth),
    perDay: sumBy(costs, (cost) => cost.perDay),
    perMonth: sumBy(costs, (cost) => cost.perMonth),
    perYear: sumBy(costs, (cost) => cost.perYear),
  };
};

export type PlugStatus = 'none' | 'ok' | 'tight' | 'over';

export interface PlugCheck {
  status: PlugStatus;
  /** Current drawn at full power, in amps. */
  amps: number;
  /** Share of the plug's rating used (0–1+); 0 when not on a plug. */
  load: number;
  /** Highest wattage the plug carries safely for long use (80% of its rating). */
  safeWatts: number;
}

/** Plug load at full power: ≤ 80% of the rating is fine, up to 100% is tight, above it is overloaded. */
export const checkPlug = (watts: number, plugAmps: number): PlugCheck => {
  const amps = watts / MAINS_VOLTAGE;
  if (plugAmps <= 0) return { status: 'none', amps, load: 0, safeWatts: 0 };
  const load = amps / plugAmps;
  return {
    status: load <= SAFE_LOAD_SHARE ? 'ok' : load <= 1 ? 'tight' : 'over',
    amps,
    load,
    safeWatts: plugAmps * MAINS_VOLTAGE * SAFE_LOAD_SHARE,
  };
};

/** Measured use this low (under a minute a day at full power) may mean the plug does not see the appliance. */
export const LOW_USE_MINUTES = 1;

export type UsageHint = 'none' | 'low';

export const usageHint = (appliance: Appliance): UsageHint =>
  appliance.usageMode === 'measured' && appliance.measuredKwh > 0 && fullPowerMinutesPerDay(appliance) < LOW_USE_MINUTES ? 'low' : 'none';

/** What the appliance form edits (numbers may be empty while typing). */
export interface ApplianceDraft {
  name: string;
  watts: number | '';
  usageMode: UsageMode;
  minutesPerDay: number | '';
  measuredKwh: number | '';
  measuredDays: number | '';
  minutesPerUse: number | '';
  plugAmps: number;
  note: string;
}

export type ApplianceErrors = Partial<Record<keyof ApplianceDraft, string>>;

const fmt = (value: number) => value.toLocaleString('id-ID');

const checkField = (value: number | '', range: { min: number; max: number }, empty: string | null): string | undefined => {
  if (value === '') return empty ?? undefined;
  return inRange(value, range) ? undefined : `Enter ${fmt(range.min)} to ${fmt(range.max)}`;
};

export const validateAppliance = (draft: ApplianceDraft): ApplianceErrors => {
  const errors: ApplianceErrors = {};
  if (!draft.name.trim()) errors.name = 'Enter a name';
  const watts = checkField(draft.watts, ELECTRICITY_LIMITS.watts, 'Enter the watts');
  if (watts) errors.watts = watts;
  if (draft.usageMode === 'minutes') {
    const minutes = checkField(draft.minutesPerDay, ELECTRICITY_LIMITS.minutesPerDay, 'Enter the minutes a day');
    if (minutes) errors.minutesPerDay = minutes;
  } else {
    const kwh = checkField(draft.measuredKwh, ELECTRICITY_LIMITS.measuredKwh, 'Enter the kWh');
    const days = checkField(draft.measuredDays, ELECTRICITY_LIMITS.measuredDays, 'Enter the days');
    if (kwh) errors.measuredKwh = kwh;
    if (days) errors.measuredDays = days;
    else if (draft.measuredDays !== '' && !Number.isInteger(draft.measuredDays)) errors.measuredDays = 'Enter whole days';
    // More than the appliance can use running non-stop: a typo in the watts, kWh or days.
    if (!kwh && !errors.measuredDays && !errors.watts && draft.measuredKwh !== '' && draft.measuredDays !== '' && draft.watts !== '') {
      const maxKwh = (draft.watts / 1000) * 24 * draft.measuredDays;
      // Small tolerance: 2.4 × 24 is 57.599… in floating point.
      if (draft.measuredKwh > maxKwh + 1e-9) errors.measuredKwh = `More than ${fmt(Math.round(maxKwh * 100) / 100)} kWh (running non-stop): check the watts, kWh or days`;
    }
  }
  const perUse = checkField(draft.minutesPerUse, ELECTRICITY_LIMITS.minutesPerUse, null);
  if (perUse) errors.minutesPerUse = perUse;
  return errors;
};

/** A valid draft as a stored appliance (fields of the other usage mode are kept at 0). */
export const draftToAppliance = (draft: ApplianceDraft, id: string): Appliance => {
  const isMeasured = draft.usageMode === 'measured';
  return {
    id,
    name: draft.name.trim(),
    watts: Number(draft.watts),
    usageMode: draft.usageMode,
    minutesPerDay: isMeasured ? 0 : Number(draft.minutesPerDay),
    measuredKwh: isMeasured ? Number(draft.measuredKwh) : 0,
    measuredDays: isMeasured ? Number(draft.measuredDays) : 0,
    minutesPerUse: draft.minutesPerUse === '' ? 0 : Number(draft.minutesPerUse),
    plugAmps: draft.plugAmps,
    note: draft.note.trim() || undefined,
  };
};

export const applianceToDraft = (appliance: Appliance): ApplianceDraft => ({
  name: appliance.name,
  watts: appliance.watts,
  usageMode: appliance.usageMode,
  minutesPerDay: appliance.usageMode === 'minutes' ? appliance.minutesPerDay : '',
  measuredKwh: appliance.usageMode === 'measured' ? appliance.measuredKwh : '',
  measuredDays: appliance.usageMode === 'measured' ? appliance.measuredDays : '',
  minutesPerUse: appliance.minutesPerUse > 0 ? appliance.minutesPerUse : '',
  plugAmps: appliance.plugAmps,
  note: appliance.note ?? '',
});

export const createEmptyApplianceDraft = (): ApplianceDraft => ({
  name: '',
  watts: '',
  usageMode: 'minutes',
  minutesPerDay: '',
  measuredKwh: '',
  measuredDays: '',
  minutesPerUse: '',
  plugAmps: 0,
  note: '',
});

export const createExampleAppliance = (id: string): Appliance => ({ id, ...EXAMPLE_APPLIANCE });

const isTariffId = (value: unknown): value is TariffId => TARIFFS.some((tariff) => tariff.id === value);

const isPlugRating = (value: unknown): value is number => PLUG_RATINGS.some((rating) => rating === value);

/** A stored appliance, or null when it cannot be used (no id, name or valid watts / use). */
export const normalizeAppliance = (raw: unknown): Appliance | null => {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return null;
  const item = raw as Record<string, unknown>;
  if (typeof item.id !== 'string' || typeof item.name !== 'string' || !item.name.trim()) return null;
  if (!inRange(item.watts, ELECTRICITY_LIMITS.watts)) return null;
  const usageMode: UsageMode = item.usageMode === 'measured' ? 'measured' : 'minutes';
  const appliance: Appliance = {
    id: item.id,
    name: item.name,
    watts: item.watts,
    usageMode,
    minutesPerDay: inRange(item.minutesPerDay, ELECTRICITY_LIMITS.minutesPerDay) ? item.minutesPerDay : 0,
    measuredKwh: inRange(item.measuredKwh, ELECTRICITY_LIMITS.measuredKwh) ? item.measuredKwh : 0,
    measuredDays:
      inRange(item.measuredDays, ELECTRICITY_LIMITS.measuredDays) && Number.isInteger(item.measuredDays) ? item.measuredDays : 0,
    minutesPerUse: inRange(item.minutesPerUse, ELECTRICITY_LIMITS.minutesPerUse) ? item.minutesPerUse : 0,
    plugAmps: isPlugRating(item.plugAmps) ? item.plugAmps : 0,
    note: typeof item.note === 'string' && item.note ? item.note : undefined,
  };
  // Measured use needs the days it covers.
  if (usageMode === 'measured' && appliance.measuredDays === 0) return null;
  return appliance;
};

export const normalizeHome = (raw: unknown): HomeState => {
  const fallback = createDefaultHome();
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return fallback;
  const home = raw as Record<string, unknown>;
  return {
    tariffId: isTariffId(home.tariffId) ? home.tariffId : fallback.tariffId,
    customTariff: inRange(home.customTariff, ELECTRICITY_LIMITS.customTariff) ? home.customTariff : 0,
    appliances: Array.isArray(home.appliances)
      ? home.appliances.map(normalizeAppliance).filter((item): item is Appliance => item !== null)
      : [],
  };
};
