export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type GoalType = 'lose' | 'maintain' | 'gain';
export type MacroPreset = 'balanced' | 'high_protein' | 'low_carb';
export type DietPreference = 'none' | 'vegetarian' | 'vegan' | 'pescatarian';
export type MealType = 'breakfast' | 'lunch' | 'dinner' | 'snack';
/** Equipment the user owns or can access. An empty list means bodyweight only. */
export type Equipment =
  | 'dumbbell'
  | 'kettlebell'
  | 'resistance_band'
  | 'pull_up_bar'
  | 'bench'
  | 'jump_rope'
  | 'barbell'
  | 'gym_machines'
  | 'cardio_machine';
export type FitnessLevel = 'beginner' | 'intermediate' | 'advanced';
export type FoodSource = 'builtin' | 'custom' | 'openfoodfacts';

/** Tags used to filter foods by diet preference. */
export type FoodTag = 'meat' | 'pork' | 'poultry' | 'seafood' | 'egg' | 'dairy' | 'alcohol';

export interface WorkoutPreferences {
  level: FitnessLevel;
  equipment: Equipment[];
  daysPerWeek: number;
  minutesPerSession: number;
  /** false = days and minutes follow the recommendation calculated from the profile. */
  isCustomSchedule: boolean;
  /** Has a mat, carpet or soft floor for lying / kneeling moves. */
  hasMat: boolean;
  /** Has a sturdy chair, table or stairs at home (dips, step-ups, incline push-ups). */
  hasFurniture: boolean;
  /** Date (YYYY-MM-DD) the current level was set; progression counts workouts from then. '' = all history. */
  levelSince: string;
}

export interface Profile {
  name: string;
  sex: Sex;
  birthDate: string;
  heightCm: number;
  activityLevel: ActivityLevel;
  goal: GoalType;
  startWeightKg: number;
  targetWeightKg: number;
  /** Planned change per week in kg (always positive). */
  weeklyRateKg: number;
  macroPreset: MacroPreset;
  dietPreference: DietPreference;
  isHalal: boolean;
  /** Lower-case keywords; foods whose name contains one are excluded from meal plans. */
  excludedKeywords: string[];
  workout: WorkoutPreferences;
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
  waistCm?: number;
  note?: string;
}

export interface NutritionValues {
  kcal: number;
  protein: number;
  carbs: number;
  fat: number;
}

export interface FoodItem extends NutritionValues {
  id: string;
  name: string;
  category: string;
  servingLabel: string;
  servingGrams: number;
  tags: FoodTag[];
  source: FoodSource;
  brand?: string;
}

/** Nutrition values are a snapshot of the total for the logged amount. */
export interface FoodLogEntry extends NutritionValues {
  id: string;
  date: string;
  meal: MealType;
  foodId: string;
  name: string;
  servings: number;
  servingLabel: string;
}

export interface LoggedExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  weightKg?: number;
}

/** How a session felt; drives progression (too hard = hold, not ready to move on). */
export type WorkoutEffort = 'easy' | 'ok' | 'hard';

export interface WorkoutLogEntry {
  id: string;
  date: string;
  name: string;
  durationMin: number;
  kcalBurned: number;
  exercises: LoggedExercise[];
  note?: string;
  effort?: WorkoutEffort;
}

export interface PlannedItem {
  foodId: string;
  servings: number;
}

export interface PlannedMeal {
  meal: MealType;
  templateId: string;
  title: string;
  items: PlannedItem[];
}

export interface MealPlanDay {
  date: string;
  meals: PlannedMeal[];
}

export interface MealPlan {
  createdAt: string;
  targetKcal: number;
  days: MealPlanDay[];
}

export interface PlannedExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSec: number;
}

export interface WorkoutPlanDay {
  /** 0 = Monday … 6 = Sunday */
  weekday: number;
  title: string;
  isRest: boolean;
  exercises: PlannedExercise[];
}

export interface WorkoutPlan {
  createdAt: string;
  preferences: WorkoutPreferences;
  goal: GoalType;
  days: WorkoutPlanDay[];
  /** Progression stage the plan was built for (e.g. "beginner-foundation"); '' for plans made before stages existed. */
  stageId: string;
  /** Built without jumping moves (beginners with a sedentary job, higher body weight or age 60+). */
  isLowImpact: boolean;
}

export type HighlightColor = 'yellow' | 'green' | 'blue' | 'pink' | 'purple';

/** A highlight and/or comment on one Bible verse. */
export interface VerseNote {
  color?: HighlightColor;
  comment?: string;
  /** The comment covers verses up to this one (same chapter); unset = only this verse. */
  commentEndVerse?: number;
  updatedAt: string;
}

export interface BibleState {
  versionId: string;
  bookId: string;
  chapter: number;
  /** Verse at the top of the screen when last read, so reading resumes (and switching version keeps) the spot. */
  verse: number;
  /** Keyed by "BOOK.chapter.verse" (e.g. "JOH.9.5"): the same key in every version. */
  notes: Record<string, VerseNote>;
}

export interface ChildMeasurement {
  id: string;
  date: string;
  weightKg?: number;
  heightCm?: number;
  headCm?: number;
  note?: string;
}

/** Routine medicines / supplements given to a child (ids from `data/childSupplements.ts`). */
export interface ChildSupplementEntry {
  id: string;
  supplementId: string;
  date: string;
  note?: string;
}

export interface Child {
  id: string;
  name: string;
  sex: Sex;
  birthDate: string;
  measurements: ChildMeasurement[];
  /** Vaccine dose id (from `data/vaccines.ts`) → date given (YYYY-MM-DD). */
  vaccines: Record<string, string>;
  supplements: ChildSupplementEntry[];
  /** Milestone id (from `data/milestones.ts`) → date it was ticked. */
  milestones: Record<string, string>;
}

export interface ParentingState {
  children: Child[];
  /** Child shown on the parenting pages; '' = first child. */
  activeChildId: string;
}

/** One fast. Times are local "YYYY-MM-DDTHH:mm" strings (as from <input type="datetime-local">). */
export interface FastingSession {
  id: string;
  /** Local date the fast started (YYYY-MM-DD). */
  date: string;
  startAt: string;
  /** Empty while the fast is running. */
  endAt?: string;
  targetHours: number;
  /** Very hungry / overate when breaking the fast. */
  isBinge?: boolean;
  note?: string;
}

export interface FastingState {
  /** Default target for new fasts, in hours (e.g. 16 for 16:8). */
  targetHours: number;
  sessions: FastingSession[];
}

/** One period: `date` is the first day of bleeding. */
export interface PeriodEntry {
  id: string;
  date: string;
  /** Last day of bleeding (inclusive); empty while ongoing or not logged. */
  endDate?: string;
  note?: string;
}

/** 1 = very bad … 5 = very good. */
export type MoodLevel = 1 | 2 | 3 | 4 | 5;

export type PeriodFlow = 'light' | 'medium' | 'heavy';

export interface JournalCommitment {
  id: string;
  text: string;
  /** When it should be done (YYYY-MM-DD); unset = no date. */
  dueDate?: string;
  /** Day it was ticked off. */
  doneDate?: string;
}

/**
 * One journal page per day. Period days live in `periods` and weight in `weights` (one source of truth each);
 * the journal form reads and writes those directly.
 */
export interface JournalEntry {
  id: string;
  date: string;
  mood?: MoodLevel;
  /** Feeling ids from `data/journal.ts`. */
  feelings: string[];
  /** PMS / cycle symptom ids from `data/journal.ts`. */
  symptoms: string[];
  flow?: PeriodFlow;
  /** Prompt id (`data/journal.ts`) → the user's words. */
  answers: Record<string, string>;
  commitments: JournalCommitment[];
  updatedAt: string;
}

export interface JournalPrefs {
  /** Prompt ids the user chose to hide. */
  hiddenPrompts: string[];
}

/** Where the gold is held: a digital gold account (Pegadaian, bank) or bars / coins at home. */
export type GoldKind = 'digital' | 'physical';

export interface GoldPurchase {
  id: string;
  date: string;
  grams: number;
  /** Price paid per gram, in rupiah. */
  pricePerGram: number;
  kind: GoldKind;
  /** Where it was bought (e.g. "Pegadaian Digital", "Antam Logam Mulia"). */
  provider: string;
  note?: string;
}

/** Inputs of the savings simulator, kept so the page reopens with the user's numbers. Money in rupiah. */
export interface SavingsSimInputs {
  monthlyIncome: number;
  savingsPercent: number;
  startingBalance: number;
  /** Expected yearly return after tax and fees, in %. */
  annualReturnPercent: number;
  /** Yearly raise of the income (and so of the savings), in %. */
  annualRaisePercent: number;
  inflationPercent: number;
  years: number;
}

export interface EmergencyFundInputs {
  monthlyExpenses: number;
  isSingleIncome: boolean;
  /** Freelance, business or commission income. */
  isIrregularIncome: boolean;
  hasDependents: boolean;
  /** 0 = use the recommended number of months. */
  targetMonths: number;
  currentFund: number;
  monthlyTopUp: number;
}

/** Where the investment planner puts money (Finance → Invest). */
export type InstrumentId = 'moneyMarket' | 'bonds' | 'gold' | 'indexFund' | 'stocks';

/** Ready-made splits by risk appetite; 'custom' uses `InvestPlanInputs.custom`. */
export type RiskProfileId = 'conservative' | 'moderate' | 'aggressive' | 'custom';

/** Percent of the money per instrument; the planner requires a total of 100. */
export type Allocation = Record<InstrumentId, number>;

/** Inputs of the investment planner, kept so the page reopens with the user's numbers. Money in rupiah. */
export interface InvestPlanInputs {
  /** Money invested at the start. */
  amount: number;
  /** Added every month (0 = none), split like the starting money. */
  monthlyTopUp: number;
  years: number;
  inflationPercent: number;
  profile: RiskProfileId;
  custom: Allocation;
}

/** An investment the user actually bought (Finance → Invest → My investments). Money in rupiah. */
export interface Holding {
  id: string;
  /** Date bought (YYYY-MM-DD). */
  date: string;
  instrument: InstrumentId;
  /** Product name, e.g. "ORI031" or a fund's name. */
  product: string;
  /** App or bank it was bought through ('' = not given). */
  app: string;
  /** Money put in. */
  amount: number;
  /** Value today as shown in the app; 0 = not entered yet (the amount put in is used). */
  currentValue: number;
  /** Date the value was entered ('' = not entered). */
  valueDate: string;
  note?: string;
}

export interface FinanceState {
  simulator: SavingsSimInputs;
  emergency: EmergencyFundInputs;
  invest: InvestPlanInputs;
  holdings: Holding[];
  goldPurchases: GoldPurchase[];
  /** Today's buyback price per gram (what a seller gets), entered by hand; 0 = not set. */
  goldBuybackPrice: number;
  /** Date the buyback price was entered ('' = not set). */
  goldPriceDate: string;
}

/** PLN household tariff group (Home → Electricity); 'custom' = the user's own rate per kWh. */
export type TariffId = 'r1-450' | 'r1-900-sub' | 'r1-900' | 'r1-1300' | 'r2-3500' | 'custom';

/** How an appliance's use is entered: minutes it runs a day, or kWh measured over some days (smart plug). */
export type UsageMode = 'minutes' | 'measured';

/** An electric appliance whose running cost is worked out (Home → Electricity). */
export interface Appliance {
  id: string;
  name: string;
  /** Rated power in watts (sticker on the appliance). */
  watts: number;
  usageMode: UsageMode;
  /** Minutes at full power per day (usageMode 'minutes'). */
  minutesPerDay: number;
  /** kWh measured (usageMode 'measured'). */
  measuredKwh: number;
  /** Days the measured kWh covers (usageMode 'measured'). */
  measuredDays: number;
  /** Minutes of one use, e.g. one shower; 0 = not shown. */
  minutesPerUse: number;
  /** Rating of the smart plug or extension it is on, in amps; 0 = straight into the wall. */
  plugAmps: number;
  note?: string;
}

export interface HomeState {
  tariffId: TariffId;
  /** Rupiah per kWh when tariffId is 'custom'; 0 = not set. */
  customTariff: number;
  appliances: Appliance[];
}

export interface AppData {
  /** Schema version (`SCHEMA_VERSION` in lib/storage.ts). */
  version: number;
  /** Random id made when this data set was started; tells a restore whether a backup comes from the same person. */
  ownerId: string;
  profile: Profile | null;
  weights: WeightEntry[];
  foodLog: FoodLogEntry[];
  workoutLog: WorkoutLogEntry[];
  customFoods: FoodItem[];
  favoriteFoodIds: string[];
  mealPlan: MealPlan | null;
  workoutPlan: WorkoutPlan | null;
  bible: BibleState;
  parenting: ParentingState;
  fasting: FastingState;
  periods: PeriodEntry[];
  journal: JournalEntry[];
  journalPrefs: JournalPrefs;
  finance: FinanceState;
  home: HomeState;
}
