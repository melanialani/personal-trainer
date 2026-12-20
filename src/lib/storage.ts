import { ALL_EQUIPMENT } from '../data/exercises';
import { BIBLE_VERSIONS } from '../data/bibleBooks';
import type {
  AppData,
  BibleState,
  Child,
  Equipment,
  FastingSession,
  FastingState,
  FinanceState,
  FoodItem,
  GoldPurchase,
  Holding,
  JournalCommitment,
  JournalEntry,
  JournalPrefs,
  MoodLevel,
  PeriodFlow,
  FoodLogEntry,
  MealPlan,
  ParentingState,
  PeriodEntry,
  Profile,
  VerseNote,
  WeightEntry,
  WorkoutLogEntry,
  WorkoutPlan,
} from '../types';
import { isDateKey, todayKey } from './date';
import { createDefaultFinance, DEFAULT_EMERGENCY, DEFAULT_SIMULATOR, isInRange, LIMITS } from './finance';
import { createDefaultHome, normalizeHome } from './electricity';
import { normalizeHolding, normalizeInvest } from './investing';

// The backup app id keeps the old "fitplan" name so existing backups keep working.
const EXPORT_APP_ID = 'fitplan';

/**
 * Shape version of AppData. Bump when a change needs more than a default (normalizeData converts older data).
 * 2: water log and water target removed, ownerId added.
 */
export const SCHEMA_VERSION = 2;

/** Version of the app (package.json), injected by Vite. */
export const APP_VERSION: string = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';

export const DEFAULT_FASTING_HOURS = 16;

const createDefaultBible = (): BibleState => ({ versionId: BIBLE_VERSIONS[0].id, bookId: 'MAT', chapter: 1, verse: 1, notes: {} });

export const createEmptyData = (): AppData => ({
  version: SCHEMA_VERSION,
  ownerId: '',
  profile: null,
  weights: [],
  foodLog: [],
  workoutLog: [],
  customFoods: [],
  favoriteFoodIds: [],
  mealPlan: null,
  workoutPlan: null,
  bible: createDefaultBible(),
  parenting: { children: [], activeChildId: '' },
  fasting: { targetHours: DEFAULT_FASTING_HOURS, sessions: [] },
  periods: [],
  journal: [],
  journalPrefs: { hiddenPrompts: [] },
  finance: createDefaultFinance(),
  home: createDefaultHome(),
});

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Converts the v1 single equipment value ('none' | 'dumbbell' | 'gym') to the equipment list. */
const normalizeEquipment = (value: unknown): Equipment[] => {
  if (Array.isArray(value)) return value.filter((item): item is Equipment => ALL_EQUIPMENT.includes(item));
  if (value === 'dumbbell') return ['dumbbell'];
  if (value === 'gym') return [...ALL_EQUIPMENT];
  return [];
};

const normalizeProfile = (raw: unknown): Profile | null => {
  if (!isRecord(raw)) return null;
  // Schema 1 profiles had a daily water target; it is no longer used.
  const { waterTargetMl: _unused, ...profile } = raw as unknown as Profile & { waterTargetMl?: number };
  const workout = (isRecord(raw.workout) ? raw.workout : {}) as Partial<Profile['workout']>;
  return {
    ...profile,
    workout: {
      level: workout.level ?? 'beginner',
      equipment: normalizeEquipment(workout.equipment),
      daysPerWeek: workout.daysPerWeek ?? 3,
      minutesPerSession: workout.minutesPerSession ?? 45,
      isCustomSchedule: workout.isCustomSchedule ?? false,
      // Older profiles had no such options; keep planning floor and furniture moves for them.
      hasMat: workout.hasMat ?? true,
      hasFurniture: workout.hasFurniture ?? true,
      levelSince: workout.levelSince ?? '',
    },
  };
};

const normalizeWorkoutPlan = (raw: unknown): WorkoutPlan | null => {
  if (!isRecord(raw)) return null;
  const plan = raw as unknown as WorkoutPlan;
  return { ...plan, stageId: plan.stageId ?? '', isLowImpact: plan.isLowImpact ?? false };
};

const isPositiveInt = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value > 0;

const normalizeBible = (raw: unknown): BibleState => {
  const fallback = createDefaultBible();
  if (!isRecord(raw)) return fallback;
  const notes: Record<string, VerseNote> = {};
  if (isRecord(raw.notes)) {
    Object.entries(raw.notes).forEach(([key, note]) => {
      if (isRecord(note) && (typeof note.color === 'string' || typeof note.comment === 'string')) notes[key] = note as unknown as VerseNote;
    });
  }
  return {
    versionId: BIBLE_VERSIONS.some((version) => version.id === raw.versionId) ? (raw.versionId as string) : fallback.versionId,
    bookId: typeof raw.bookId === 'string' ? raw.bookId : fallback.bookId,
    chapter: isPositiveInt(raw.chapter) ? raw.chapter : fallback.chapter,
    verse: isPositiveInt(raw.verse) ? raw.verse : fallback.verse,
    notes,
  };
};


const pickDateMap = (raw: unknown): Record<string, string> => {
  const map: Record<string, string> = {};
  if (isRecord(raw)) Object.entries(raw).forEach(([key, value]) => isDateKey(value) && (map[key] = value));
  return map;
};

const pickRecordsWithDate = <T extends { id: string; date: string }>(raw: unknown): T[] =>
  Array.isArray(raw)
    ? raw.filter((item): item is T => isRecord(item) && typeof item.id === 'string' && isDateKey(item.date))
    : [];

const normalizeChild = (raw: unknown): Child | null => {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !isDateKey(raw.birthDate)) return null;
  return {
    id: raw.id,
    name: typeof raw.name === 'string' ? raw.name : '',
    sex: raw.sex === 'male' ? 'male' : 'female',
    birthDate: raw.birthDate,
    measurements: pickRecordsWithDate(raw.measurements),
    vaccines: pickDateMap(raw.vaccines),
    supplements: pickRecordsWithDate(raw.supplements),
    milestones: pickDateMap(raw.milestones),
  };
};

const normalizeParenting = (raw: unknown): ParentingState => {
  if (!isRecord(raw)) return { children: [], activeChildId: '' };
  const children = Array.isArray(raw.children)
    ? raw.children.map(normalizeChild).filter((child): child is Child => child !== null)
    : [];
  const activeChildId = typeof raw.activeChildId === 'string' && children.some((c) => c.id === raw.activeChildId) ? raw.activeChildId : '';
  return { children, activeChildId };
};

const isDateTimeKey = (value: unknown): value is string => typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value);

const isFastingHours = (value: unknown): value is number => typeof value === 'number' && value >= 1 && value <= 72;

const normalizeFastingSession = (raw: unknown): FastingSession | null => {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !isDateTimeKey(raw.startAt)) return null;
  return {
    id: raw.id,
    date: raw.startAt.slice(0, 10),
    startAt: raw.startAt,
    endAt: isDateTimeKey(raw.endAt) && raw.endAt > raw.startAt ? raw.endAt : undefined,
    targetHours: isFastingHours(raw.targetHours) ? raw.targetHours : DEFAULT_FASTING_HOURS,
    isBinge: raw.isBinge === true ? true : undefined,
    note: typeof raw.note === 'string' && raw.note ? raw.note : undefined,
  };
};

const normalizeFasting = (raw: unknown): FastingState => {
  if (!isRecord(raw)) return { targetHours: DEFAULT_FASTING_HOURS, sessions: [] };
  const sessions = Array.isArray(raw.sessions)
    ? raw.sessions.map(normalizeFastingSession).filter((session): session is FastingSession => session !== null)
    : [];
  return { targetHours: isFastingHours(raw.targetHours) ? raw.targetHours : DEFAULT_FASTING_HOURS, sessions };
};

const normalizePeriods = (raw: unknown): PeriodEntry[] =>
  pickRecordsWithDate<PeriodEntry>(raw).map((entry) => ({
    id: entry.id,
    date: entry.date,
    endDate: isDateKey(entry.endDate) && entry.endDate >= entry.date ? entry.endDate : undefined,
    note: typeof entry.note === 'string' && entry.note ? entry.note : undefined,
  }));

const isFiniteNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

const keepValid = <T>(raw: unknown, isValid: (item: Record<string, unknown>) => boolean): T[] =>
  Array.isArray(raw) ? (raw.filter((item) => isRecord(item) && isValid(item)) as T[]) : [];

const hasIdAndDate = (item: Record<string, unknown>) => typeof item.id === 'string' && isDateKey(item.date);

const hasNutrition = (item: Record<string, unknown>) =>
  isFiniteNumber(item.kcal) && isFiniteNumber(item.protein) && isFiniteNumber(item.carbs) && isFiniteNumber(item.fat);

const isWeightEntry = (item: Record<string, unknown>) => hasIdAndDate(item) && isFiniteNumber(item.weightKg) && item.weightKg > 0;

const isFoodLogEntry = (item: Record<string, unknown>) =>
  hasIdAndDate(item) && typeof item.name === 'string' && typeof item.meal === 'string' && isFiniteNumber(item.servings) && hasNutrition(item);

const isWorkoutLogEntry = (item: Record<string, unknown>) =>
  hasIdAndDate(item) && typeof item.name === 'string' && isFiniteNumber(item.durationMin) && isFiniteNumber(item.kcalBurned) && Array.isArray(item.exercises);

const isFoodItem = (item: Record<string, unknown>) => typeof item.id === 'string' && typeof item.name === 'string' && hasNutrition(item);

const normalizeMealPlan = (raw: unknown): MealPlan | null =>
  isRecord(raw) && Array.isArray(raw.days) && raw.days.every(isRecord) ? (raw as unknown as MealPlan) : null;

const isMood = (value: unknown): value is MoodLevel => value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
const isFlow = (value: unknown): value is PeriodFlow => value === 'light' || value === 'medium' || value === 'heavy';
const pickStrings = (raw: unknown): string[] => (Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []);

const normalizeCommitment = (raw: unknown): JournalCommitment | null => {
  if (!isRecord(raw) || typeof raw.id !== 'string' || typeof raw.text !== 'string') return null;
  return {
    id: raw.id,
    text: raw.text,
    dueDate: isDateKey(raw.dueDate) ? raw.dueDate : undefined,
    doneDate: isDateKey(raw.doneDate) ? raw.doneDate : undefined,
  };
};

const normalizeJournalEntry = (raw: unknown): JournalEntry | null => {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !isDateKey(raw.date)) return null;
  const answers: Record<string, string> = {};
  if (isRecord(raw.answers)) Object.entries(raw.answers).forEach(([key, value]) => typeof value === 'string' && (answers[key] = value));
  return {
    id: raw.id,
    date: raw.date,
    mood: isMood(raw.mood) ? raw.mood : undefined,
    feelings: pickStrings(raw.feelings),
    symptoms: pickStrings(raw.symptoms),
    flow: isFlow(raw.flow) ? raw.flow : undefined,
    answers,
    commitments: Array.isArray(raw.commitments) ? raw.commitments.map(normalizeCommitment).filter((item): item is JournalCommitment => item !== null) : [],
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : '',
  };
};

const normalizeJournal = (raw: unknown): JournalEntry[] =>
  Array.isArray(raw) ? raw.map(normalizeJournalEntry).filter((entry): entry is JournalEntry => entry !== null) : [];

const normalizeJournalPrefs = (raw: unknown): JournalPrefs => ({ hiddenPrompts: isRecord(raw) ? pickStrings(raw.hiddenPrompts) : [] });

const pickInRange = (value: unknown, range: { min: number; max: number }, fallback: number): number =>
  isInRange(value, range) ? value : fallback;

const normalizeGoldPurchase = (raw: unknown): GoldPurchase | null => {
  if (!isRecord(raw) || typeof raw.id !== 'string' || !isDateKey(raw.date)) return null;
  if (!isInRange(raw.grams, LIMITS.grams) || !isInRange(raw.pricePerGram, LIMITS.goldPrice)) return null;
  return {
    id: raw.id,
    date: raw.date,
    grams: raw.grams,
    pricePerGram: raw.pricePerGram,
    kind: raw.kind === 'physical' ? 'physical' : 'digital',
    provider: typeof raw.provider === 'string' ? raw.provider : '',
    note: typeof raw.note === 'string' && raw.note ? raw.note : undefined,
  };
};

const normalizeFinance = (raw: unknown): FinanceState => {
  const fallback = createDefaultFinance();
  if (!isRecord(raw)) return fallback;
  const sim = isRecord(raw.simulator) ? raw.simulator : {};
  const em = isRecord(raw.emergency) ? raw.emergency : {};
  return {
    simulator: {
      monthlyIncome: pickInRange(sim.monthlyIncome, LIMITS.money, DEFAULT_SIMULATOR.monthlyIncome),
      savingsPercent: pickInRange(sim.savingsPercent, LIMITS.percent, DEFAULT_SIMULATOR.savingsPercent),
      startingBalance: pickInRange(sim.startingBalance, LIMITS.money, DEFAULT_SIMULATOR.startingBalance),
      annualReturnPercent: pickInRange(sim.annualReturnPercent, LIMITS.annualReturn, DEFAULT_SIMULATOR.annualReturnPercent),
      annualRaisePercent: pickInRange(sim.annualRaisePercent, LIMITS.rate, DEFAULT_SIMULATOR.annualRaisePercent),
      inflationPercent: pickInRange(sim.inflationPercent, LIMITS.rate, DEFAULT_SIMULATOR.inflationPercent),
      years: isInRange(sim.years, LIMITS.years) && Number.isInteger(sim.years) ? sim.years : DEFAULT_SIMULATOR.years,
    },
    emergency: {
      monthlyExpenses: pickInRange(em.monthlyExpenses, LIMITS.money, DEFAULT_EMERGENCY.monthlyExpenses),
      isSingleIncome: em.isSingleIncome === true,
      isIrregularIncome: em.isIrregularIncome === true,
      hasDependents: em.hasDependents === true,
      targetMonths:
        isInRange(em.targetMonths, LIMITS.targetMonths) && Number.isInteger(em.targetMonths) ? em.targetMonths : DEFAULT_EMERGENCY.targetMonths,
      currentFund: pickInRange(em.currentFund, LIMITS.money, DEFAULT_EMERGENCY.currentFund),
      monthlyTopUp: pickInRange(em.monthlyTopUp, LIMITS.money, DEFAULT_EMERGENCY.monthlyTopUp),
    },
    invest: normalizeInvest(raw.invest),
    holdings: Array.isArray(raw.holdings) ? raw.holdings.map(normalizeHolding).filter((item): item is Holding => item !== null) : [],
    goldPurchases: Array.isArray(raw.goldPurchases)
      ? raw.goldPurchases.map(normalizeGoldPurchase).filter((item): item is GoldPurchase => item !== null)
      : [],
    goldBuybackPrice: isInRange(raw.goldBuybackPrice, LIMITS.goldPrice) ? raw.goldBuybackPrice : 0,
    goldPriceDate: isDateKey(raw.goldPriceDate) ? raw.goldPriceDate : '',
  };
};

/**
 * Fills missing fields with defaults and drops malformed records, so older, partial or hand-edited data keeps
 * working. Every record the app itself writes must pass unchanged (covered by storage.test.ts).
 */
export const normalizeData = (raw: unknown): AppData => {
  const empty = createEmptyData();
  if (!isRecord(raw)) return empty;
  return {
    version: SCHEMA_VERSION,
    ownerId: typeof raw.ownerId === 'string' ? raw.ownerId : '',
    profile: normalizeProfile(raw.profile),
    weights: keepValid<WeightEntry>(raw.weights, isWeightEntry),
    foodLog: keepValid<FoodLogEntry>(raw.foodLog, isFoodLogEntry),
    workoutLog: keepValid<WorkoutLogEntry>(raw.workoutLog, isWorkoutLogEntry),
    customFoods: keepValid<FoodItem>(raw.customFoods, isFoodItem),
    favoriteFoodIds: Array.isArray(raw.favoriteFoodIds) ? raw.favoriteFoodIds.filter((id): id is string => typeof id === 'string') : [],
    mealPlan: normalizeMealPlan(raw.mealPlan),
    workoutPlan: normalizeWorkoutPlan(raw.workoutPlan),
    bible: normalizeBible(raw.bible),
    parenting: normalizeParenting(raw.parenting),
    fasting: normalizeFasting(raw.fasting),
    periods: normalizePeriods(raw.periods),
    journal: normalizeJournal(raw.journal),
    journalPrefs: normalizeJournalPrefs(raw.journalPrefs),
    finance: normalizeFinance(raw.finance),
    home: normalizeHome(raw.home),
  };
};

/** True when the data holds anything the user entered (a fresh install has none). */
export const hasUserData = (data: AppData): boolean =>
  data.profile !== null ||
  data.weights.length > 0 ||
  data.foodLog.length > 0 ||
  data.workoutLog.length > 0 ||
  data.customFoods.length > 0 ||
  data.mealPlan !== null ||
  data.workoutPlan !== null ||
  Object.keys(data.bible.notes).length > 0 ||
  data.parenting.children.length > 0 ||
  data.fasting.sessions.length > 0 ||
  data.periods.length > 0 ||
  data.journal.length > 0 ||
  data.finance.goldPurchases.length > 0 ||
  data.finance.holdings.length > 0 ||
  data.home.appliances.length > 0;

/** Size of the data as stored (UTF-8 bytes of its JSON). */
export const dataSizeBytes = (data: AppData): number => new Blob([JSON.stringify(data)]).size;

/**
 * Fingerprint of the user's records, used to tell whether anything changed since the last backup.
 * The Bible reading position is left out: it moves while reading and is not worth a backup reminder.
 */
export const dataFingerprint = (data: AppData): string => {
  const { versionId: _v, bookId: _b, chapter: _c, verse: _vs, ...bible } = data.bible;
  const text = JSON.stringify({ ...data, bible });
  // FNV-1a, 32 bit: fast and good enough to detect a change (not for security).
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return `${text.length.toString(36)}-${(hash >>> 0).toString(36)}`;
};

export interface BackupFile {
  app: typeof EXPORT_APP_ID;
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  data: AppData;
}

export const createBackupFile = (data: AppData, now = new Date()): BackupFile => ({
  app: EXPORT_APP_ID,
  appVersion: APP_VERSION,
  schemaVersion: SCHEMA_VERSION,
  exportedAt: now.toISOString(),
  data,
});

export const backupFileName = (prefix = 'lifeplan-backup'): string => `${prefix}-${todayKey()}.json`;

export const serializeBackup = (data: AppData): string => JSON.stringify(createBackupFile(data), null, 2);

/** Backups larger than this are refused (far above any real data; guards against picking a wrong, huge file). */
export const MAX_BACKUP_BYTES = 200 * 1024 * 1024;

export interface ParsedBackup {
  data: AppData;
  exportedAt: string | null;
  appVersion: string | null;
}

/** Parses a backup file. Throws with a user-facing message when it cannot be restored. */
export const parseBackupFile = (text: string): ParsedBackup => {
  if (text.length > MAX_BACKUP_BYTES) throw new Error('This file is too large to be a LifePlan backup.');
  if (text.trim() === '') throw new Error('The file is empty.');
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('The file is not a valid backup (it may be damaged or incomplete).');
  }
  if (!isRecord(parsed) || parsed.app !== EXPORT_APP_ID || !isRecord(parsed.data)) {
    throw new Error('This file is not a LifePlan backup.');
  }
  const version = parsed.data.version;
  if (typeof version === 'number' && version > SCHEMA_VERSION) {
    throw new Error('This backup was made by a newer version of LifePlan. Reload the app to update it, then try again.');
  }
  return {
    data: normalizeData(parsed.data),
    exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : null,
    appVersion: typeof parsed.appVersion === 'string' ? parsed.appVersion : null,
  };
};

const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Explains why a backup looks like it belongs to someone else (or another device's separate data), or null.
 * Only matters when this browser already holds data that a restore would replace.
 */
export const describeOwnerMismatch = (current: AppData, incoming: AppData): string | null => {
  if (!hasUserData(current) || !hasUserData(incoming)) return null;
  const currentName = current.profile?.name ?? '';
  const incomingName = incoming.profile?.name ?? '';
  if (currentName && incomingName && !sameName(currentName, incomingName)) {
    return `The backup belongs to "${incomingName}", but the data in this browser belongs to "${currentName}".`;
  }
  if (current.ownerId && incoming.ownerId && current.ownerId !== incoming.ownerId) {
    return 'The backup was started on a different device or by a different person than the data in this browser.';
  }
  return null;
};
