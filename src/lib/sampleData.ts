import type { AppData, FoodLogEntry, Profile, WeightEntry, WorkoutLogEntry } from '../types';
import { calcDailyTargets, kcalFromMet } from './calc';
import { addDays, todayKey, weekdayIndex } from './date';
import { createFoodLogEntry, findFood } from './foods';
import { createDefaultHome, createExampleAppliance } from './electricity';
import { createDefaultFinance, DEFAULT_EMERGENCY, DEFAULT_SIMULATOR } from './finance';
import { createId } from './id';
import { roundTo1 } from './math';
import { generateMealPlan } from './mealPlanGenerator';
import { createEmptyData } from './storage';
import { assessTrainingForProfile, estimateSession, generateWorkoutPlan } from './workoutGenerator';

const SAMPLE_PROFILE: Profile = {
  name: 'Rina',
  sex: 'female',
  birthDate: '1994-05-12',
  heightCm: 160,
  activityLevel: 'light',
  goal: 'lose',
  startWeightKg: 68.4,
  targetWeightKg: 58,
  weeklyRateKg: 0.5,
  macroPreset: 'high_protein',
  dietPreference: 'none',
  isHalal: true,
  excludedKeywords: [],
  workout: { level: 'beginner', equipment: ['dumbbell', 'resistance_band'], daysPerWeek: 3, minutesPerSession: 45, isCustomSchedule: false, hasMat: true, hasFurniture: true, levelSince: '' },
};

/** Builds six weeks of realistic history so every screen has something to show. */
export const buildSampleData = (): AppData => {
  const today = todayKey();
  const startDate = addDays(today, -42);

  const weights: WeightEntry[] = [];
  for (let day = 0; day <= 42; day += 1) {
    if (day % 7 === 3 || day % 7 === 6) continue; // skipped weigh-ins
    const trend = SAMPLE_PROFILE.startWeightKg - day * 0.075;
    const noise = Math.sin(day * 1.7) * 0.35;
    weights.push({
      id: createId(),
      date: addDays(startDate, day),
      weightKg: roundTo1(trend + noise),
      waistCm: day % 7 === 0 ? roundTo1(84 - day * 0.08) : undefined,
    });
  }

  const targets = calcDailyTargets(SAMPLE_PROFILE, weights);
  // History follows the plan the user would have had before these workouts were logged.
  const historyWorkoutPlan = generateWorkoutPlan(assessTrainingForProfile(SAMPLE_PROFILE, weights, []), SAMPLE_PROFILE.goal);
  const historyPlan = generateMealPlan(SAMPLE_PROFILE, targets.kcal, addDays(today, -6), [], 7);

  const foodLog: FoodLogEntry[] = historyPlan.days.flatMap((day) =>
    day.meals
      // Today only has breakfast and lunch logged so far.
      .filter((meal) => day.date !== today || meal.meal === 'breakfast' || meal.meal === 'lunch')
      .flatMap((meal) =>
        meal.items.flatMap((item) => {
          const food = findFood(item.foodId, []);
          return food ? [createFoodLogEntry({ food, servings: item.servings, date: day.date, meal: meal.meal })] : [];
        }),
      ),
  );

  const workoutLog: WorkoutLogEntry[] = [];
  for (let day = 1; day <= 14; day += 1) {
    const date = addDays(today, -day);
    const planDay = historyWorkoutPlan.days[weekdayIndex(date)];
    if (planDay.isRest) {
      if (day % 3 === 0) {
        workoutLog.push({ id: createId(), date, name: 'Walking, brisk (6 km/h)', durationMin: 30, kcalBurned: kcalFromMet(4.3, targets.weightKg, 30), exercises: [], note: 'Evening walk around the complex' });
      }
      continue;
    }
    const estimate = estimateSession(planDay.exercises, targets.weightKg);
    workoutLog.push({
      id: createId(),
      date,
      name: planDay.title,
      durationMin: estimate.minutes,
      kcalBurned: estimate.kcal,
      exercises: planDay.exercises.map(({ exerciseId, sets, reps }) => ({ exerciseId, sets, reps, weightKg: exerciseId.startsWith('db-') || exerciseId === 'goblet-squat' ? 5 : undefined })),
      effort: day % 5 === 0 ? 'easy' : 'ok',
    });
  }

  return {
    ...createEmptyData(),
    profile: SAMPLE_PROFILE,
    weights,
    foodLog,
    workoutLog,
    favoriteFoodIds: ['oatmeal', 'chicken-breast', 'egg-boiled', 'banana', 'tempe-bacem'],
    mealPlan: generateMealPlan(SAMPLE_PROFILE, targets.kcal, today, []),
    workoutPlan: generateWorkoutPlan(assessTrainingForProfile(SAMPLE_PROFILE, weights, workoutLog), SAMPLE_PROFILE.goal),
    finance: {
      ...createDefaultFinance(),
      simulator: { ...DEFAULT_SIMULATOR, monthlyIncome: 9_500_000, savingsPercent: 20, startingBalance: 8_000_000 },
      emergency: { ...DEFAULT_EMERGENCY, monthlyExpenses: 6_500_000, hasDependents: true, currentFund: 18_000_000, monthlyTopUp: 1_000_000 },
      // Monthly digital-gold top-ups plus one printed bar.
      goldPurchases: [
        { id: createId(), date: addDays(today, -150), grams: 0.42, pricePerGram: 2_380_000, kind: 'digital', provider: 'Pegadaian Digital' },
        { id: createId(), date: addDays(today, -120), grams: 0.41, pricePerGram: 2_430_000, kind: 'digital', provider: 'Pegadaian Digital' },
        { id: createId(), date: addDays(today, -90), grams: 2, pricePerGram: 2_520_000, kind: 'physical', provider: 'Antam Logam Mulia', note: 'Sertifikat CertiEye, disimpan di lemari besi' },
        { id: createId(), date: addDays(today, -60), grams: 0.4, pricePerGram: 2_490_000, kind: 'digital', provider: 'Pegadaian Digital' },
        { id: createId(), date: addDays(today, -30), grams: 0.39, pricePerGram: 2_560_000, kind: 'digital', provider: 'Pegadaian Digital' },
      ],
      goldBuybackPrice: 2_410_000,
      goldPriceDate: today,
    },
    home: {
      ...createDefaultHome(),
      appliances: [
        createExampleAppliance(createId()),
        { id: createId(), name: 'Air conditioner 1/2 PK', watts: 400, usageMode: 'minutes', minutesPerDay: 480, measuredKwh: 0, measuredDays: 0, minutesPerUse: 0, plugAmps: 0 },
      ],
    },
  };
};
