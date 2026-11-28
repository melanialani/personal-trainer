import { describe, expect, it } from 'vitest';
import { buildFullData } from '../test/fullData';
import { buildSampleData } from './sampleData';
import {
  SCHEMA_VERSION,
  createBackupFile,
  createEmptyData,
  dataFingerprint,
  describeOwnerMismatch,
  hasUserData,
  normalizeData,
  parseBackupFile,
  serializeBackup,
} from './storage';

const roundTrip = (data = buildFullData()) => parseBackupFile(serializeBackup(data)).data;

describe('backup round trip (positive)', () => {
  it('restores every field of a full data set unchanged', () => {
    const data = buildFullData();
    expect(roundTrip(data)).toEqual(data);
  });

  it('keeps every top-level key of AppData in the backup file', () => {
    const file = JSON.parse(serializeBackup(buildFullData()));
    expect(Object.keys(file.data).sort()).toEqual(Object.keys(createEmptyData()).sort());
  });

  it('every record the app writes passes normalizeData unchanged (nothing silently dropped)', () => {
    const sample = buildSampleData();
    expect(normalizeData(JSON.parse(JSON.stringify(sample)))).toEqual(JSON.parse(JSON.stringify(sample)));
  });

  it('stores app and schema version and export time in the file', () => {
    const file = createBackupFile(buildFullData(), new Date('2026-11-28T10:00:00Z'));
    expect(file).toMatchObject({ app: 'fitplan', appVersion: 'test', schemaVersion: SCHEMA_VERSION, exportedAt: '2026-11-28T10:00:00.000Z' });
    const parsed = parseBackupFile(JSON.stringify(file));
    expect(parsed.exportedAt).toBe('2026-11-28T10:00:00.000Z');
    expect(parsed.appVersion).toBe('test');
  });

  it('restores an empty data set', () => {
    expect(roundTrip(createEmptyData())).toEqual(createEmptyData());
  });

  it('keeps unicode text (Indonesian, emoji) intact', () => {
    const data = buildFullData();
    data.periods[0].note = 'Kram 😣 — “nyeri” é';
    expect(roundTrip(data).periods[0].note).toBe('Kram 😣 — “nyeri” é');
  });
});

describe('old backups (schema 1)', () => {
  const full = buildFullData();
  const v1 = () => {
    const { ownerId: _o, ...rest } = JSON.parse(JSON.stringify(full)) as typeof full;
    return { ...rest, version: 1, water: { '2026-11-01': 1500 }, profile: { ...rest.profile, waterTargetMl: 2000 } };
  };

  it('restores a schema 1 backup and drops the removed water log and water target', () => {
    const data = parseBackupFile(JSON.stringify({ app: 'fitplan', exportedAt: '2025-01-01T00:00:00Z', data: v1() })).data;
    expect(data.version).toBe(SCHEMA_VERSION);
    expect(data).not.toHaveProperty('water');
    expect(data.profile).not.toHaveProperty('waterTargetMl');
    expect(data.ownerId).toBe('');
    const { ownerId: _a, version: _va, ...expected } = JSON.parse(JSON.stringify(full)) as typeof full;
    const { ownerId: _b, version: _vb, ...actual } = JSON.parse(JSON.stringify(data)) as typeof data;
    expect(actual).toEqual(expected);
  });

  it('restores a backup without exportedAt / appVersion', () => {
    const parsed = parseBackupFile(JSON.stringify({ app: 'fitplan', data: v1() }));
    expect(parsed.exportedAt).toBeNull();
    expect(parsed.appVersion).toBeNull();
    expect(parsed.data.weights.length).toBeGreaterThan(0);
  });
});

describe('invalid backup files (negative)', () => {
  const cases: [string, string, RegExp][] = [
    ['empty file', '', /empty/],
    ['whitespace only', '   \n ', /empty/],
    ['not JSON', 'hello', /not a valid backup/],
    ['truncated JSON', serializeBackup(buildFullData()).slice(0, 500), /not a valid backup/],
    ['JSON array', '[1,2,3]', /not a LifePlan backup/],
    ['JSON null', 'null', /not a LifePlan backup/],
    ['another app', JSON.stringify({ app: 'other', data: {} }), /not a LifePlan backup/],
    ['missing data', JSON.stringify({ app: 'fitplan' }), /not a LifePlan backup/],
    ['data is a string', JSON.stringify({ app: 'fitplan', data: 'x' }), /not a LifePlan backup/],
    ['newer schema', JSON.stringify({ app: 'fitplan', data: { ...createEmptyData(), version: SCHEMA_VERSION + 1 } }), /newer version/],
    ['binary garbage (image renamed to .json)', '\u0089PNG\r\n\u001a\n\u0000\u0000', /not a valid backup/],
  ];
  it.each(cases)('rejects %s', (_label, text, message) => {
    expect(() => parseBackupFile(text)).toThrow(message);
  });

  it('rejects files over the size limit without parsing them', () => {
    const huge = { length: 300 * 1024 * 1024, trim: () => 'x' } as unknown as string;
    expect(() => parseBackupFile(huge)).toThrow(/too large/);
  });

  it('drops malformed records but keeps the valid ones', () => {
    const data = buildFullData();
    const raw = JSON.parse(JSON.stringify(data));
    raw.weights.push({ id: 'bad-1', date: 'yesterday', weightKg: 60 }, { id: 'bad-2', date: '2026-01-01', weightKg: 'sixty' }, null, 'x');
    raw.foodLog.push({ id: 'bad-3', date: '2026-01-01' });
    raw.workoutLog.push({ id: 'bad-4' });
    raw.customFoods.push({ name: 'no id', kcal: 1, protein: 1, carbs: 1, fat: 1 });
    raw.favoriteFoodIds.push(42);
    raw.periods.push({ id: 'p-bad', date: '2026-13-45' });
    raw.mealPlan = { days: 'nope' };
    const restored = parseBackupFile(JSON.stringify({ app: 'fitplan', data: raw })).data;
    expect(restored.weights).toEqual(data.weights);
    expect(restored.foodLog).toEqual(data.foodLog);
    expect(restored.workoutLog).toEqual(data.workoutLog);
    expect(restored.customFoods).toEqual(data.customFoods);
    expect(restored.favoriteFoodIds).toEqual(data.favoriteFoodIds);
    expect(restored.periods).toEqual(data.periods);
    expect(restored.mealPlan).toBeNull();
  });

  it('turns wrong top-level types into defaults instead of crashing', () => {
    const restored = parseBackupFile(
      JSON.stringify({ app: 'fitplan', data: { weights: 'x', foodLog: {}, bible: 5, parenting: [], fasting: 'x', periods: null, profile: 'x' } }),
    ).data;
    expect(restored).toEqual(createEmptyData());
  });
});

describe('whose data is it', () => {
  it('flags a backup with another profile name when this browser has data', () => {
    const current = buildFullData();
    const other = { ...buildFullData(), ownerId: 'owner-budi', profile: { ...buildFullData().profile!, name: 'Budi' } };
    expect(describeOwnerMismatch(current, other)).toMatch(/Budi.*Rina/);
  });

  it('flags a different owner id even with the same name', () => {
    expect(describeOwnerMismatch(buildFullData(), { ...buildFullData(), ownerId: 'other' })).toMatch(/different device or by a different person/);
  });

  it('treats names case-insensitively and ignores an old backup without owner id', () => {
    const incoming = { ...buildFullData(), ownerId: '', profile: { ...buildFullData().profile!, name: ' rina ' } };
    expect(describeOwnerMismatch(buildFullData(), incoming)).toBeNull();
  });

  it('does not warn when this browser is empty or the backup is empty', () => {
    expect(describeOwnerMismatch(createEmptyData(), buildFullData())).toBeNull();
    expect(describeOwnerMismatch(buildFullData(), createEmptyData())).toBeNull();
  });

  it('hasUserData is false for a fresh install and true for any record', () => {
    expect(hasUserData(createEmptyData())).toBe(false);
    expect(hasUserData({ ...createEmptyData(), periods: [{ id: 'p', date: '2026-01-01' }] })).toBe(true);
  });
});

describe('data fingerprint', () => {
  it('changes when a record changes', () => {
    const data = buildFullData();
    expect(dataFingerprint({ ...data, periods: [] })).not.toBe(dataFingerprint(data));
  });

  it('ignores the Bible reading position', () => {
    const data = buildFullData();
    expect(dataFingerprint({ ...data, bible: { ...data.bible, chapter: 9, verse: 2 } })).toBe(dataFingerprint(data));
  });
});
