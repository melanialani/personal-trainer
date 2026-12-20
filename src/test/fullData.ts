import { buildSampleData } from '../lib/sampleData';
import type { AppData } from '../types';

/** Data with every kind of record filled in, so round-trip tests notice any field a backup or restore drops. */
export const buildFullData = (): AppData => {
  const sample = buildSampleData();
  return {
    ...sample,
    ownerId: 'owner-rina',
    customFoods: [
      { id: 'custom-1', name: 'Nasi uduk rumah', category: 'Grains', servingLabel: '1 piring', servingGrams: 250, kcal: 420, protein: 9, carbs: 60, fat: 15, tags: [], source: 'custom' },
    ],
    bible: {
      versionId: sample.bible.versionId,
      bookId: 'JOH',
      chapter: 3,
      verse: 16,
      notes: {
        'JOH.3.16': { color: 'yellow', comment: 'Kasih Allah', commentEndVerse: 17, updatedAt: '2026-11-01T10:00:00.000Z' },
        'PSA.23.1': { color: 'green', updatedAt: '2026-11-02T10:00:00.000Z' },
      },
    },
    parenting: {
      activeChildId: 'child-1',
      children: [
        {
          id: 'child-1',
          name: 'Aya',
          sex: 'female',
          birthDate: '2023-03-10',
          measurements: [{ id: 'm-1', date: '2026-10-01', weightKg: 13.2, heightCm: 92, headCm: 48, note: 'Posyandu' }],
          vaccines: { 'hepb-0': '2023-03-10', 'bcg-1': '2023-04-01' },
          supplements: [{ id: 's-1', supplementId: 'vitamin-a', date: '2026-08-05', note: 'Kapsul merah' }],
          milestones: { 'walks-alone': '2024-04-01' },
        },
      ],
    },
    fasting: {
      targetHours: 14,
      sessions: [
        { id: 'f-1', date: '2026-11-20', startAt: '2026-11-20T20:00', endAt: '2026-11-21T12:00', targetHours: 16, note: 'Lancar' },
        { id: 'f-2', date: '2026-11-22', startAt: '2026-11-22T20:00', endAt: '2026-11-23T10:00', targetHours: 16, isBinge: true },
      ],
    },
    periods: [
      { id: 'p-1', date: '2026-10-03', endDate: '2026-10-08', note: 'Kram hari 1' },
      { id: 'p-2', date: '2026-11-01' },
    ],
    journal: [
      {
        id: 'j-1',
        date: '2026-11-01',
        mood: 2,
        feelings: ['tired', 'grateful'],
        symptoms: ['cramps'],
        flow: 'heavy',
        answers: { feeling: 'lelah', grateful: 'anakku sehat', sins: 'tidak sabar', request: 'kesehatan ibu' },
        commitments: [
          { id: 'c-1', text: 'Minta maaf ke kakak', dueDate: '2026-11-02', doneDate: '2026-11-02' },
          { id: 'c-2', text: 'Doa rosario', dueDate: '2026-11-08' },
          { id: 'c-3', text: 'Olahraga pagi' },
        ],
        updatedAt: '2026-11-01T21:00:00.000Z',
      },
      { id: 'j-2', date: '2026-11-02', mood: 5, feelings: [], symptoms: [], answers: { happened: 'Hari yang baik' }, commitments: [], updatedAt: '2026-11-02T21:00:00.000Z' },
    ],
    journalPrefs: { hiddenPrompts: ['reflection'] },
    finance: {
      simulator: { monthlyIncome: 12_500_000, savingsPercent: 25, startingBalance: 5_000_000, annualReturnPercent: 5.5, annualRaisePercent: 4, inflationPercent: 2.5, years: 15 },
      emergency: { monthlyExpenses: 7_000_000, isSingleIncome: true, isIrregularIncome: false, hasDependents: true, targetMonths: 9, currentFund: 15_000_000, monthlyTopUp: 1_500_000 },
      invest: {
        amount: 50_000_000,
        monthlyTopUp: 1_000_000,
        years: 12,
        inflationPercent: 3.5,
        profile: 'custom',
        custom: { moneyMarket: 20, bonds: 25, gold: 15, indexFund: 30, stocks: 10 },
      },
      holdings: [
        { id: 'h-1', date: '2026-11-02', instrument: 'moneyMarket', product: 'RD Pasar Uang A', app: 'Bareksa', amount: 15_000_000, currentValue: 15_120_000, valueDate: '2026-12-01' },
        { id: 'h-2', date: '2026-11-20', instrument: 'indexFund', product: 'RD Indeks LQ45', app: 'Bibit', amount: 1_000_000, currentValue: 0, valueDate: '', note: 'Cicilan 1 dari 6' },
      ],
      goldPurchases: [
        { id: 'g-1', date: '2026-09-01', grams: 0.5, pricePerGram: 1_950_000, kind: 'digital', provider: 'Pegadaian Digital' },
        { id: 'g-2', date: '2026-10-15', grams: 5, pricePerGram: 2_100_000, kind: 'physical', provider: 'Antam Logam Mulia', note: 'Sertifikat di lemari' },
      ],
      goldBuybackPrice: 2_050_000,
      goldPriceDate: '2026-11-30',
    },
    home: {
      tariffId: 'custom',
      customTariff: 1520.5,
      appliances: [
        {
          id: 'a-1',
          name: 'Water heater',
          watts: 2400,
          usageMode: 'measured',
          minutesPerDay: 0,
          measuredKwh: 57.15,
          measuredDays: 352,
          minutesPerUse: 10,
          plugAmps: 16,
          note: 'Smart plug',
        },
        { id: 'a-2', name: 'Rice cooker', watts: 350, usageMode: 'minutes', minutesPerDay: 90, measuredKwh: 0, measuredDays: 0, minutesPerUse: 0, plugAmps: 0 },
      ],
    },
  };
};
