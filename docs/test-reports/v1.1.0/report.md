# Test report — v1.1.0

- **Date:** 2026-11-28
- **Scope:** storage in IndexedDB + move button, restore = replace only, backup reminder, water log removed,
  versioning, and fixes for the 7 bugs found in the v1.0.0 baseline. See `CHANGELOG.md`.
- **Checks:** `npm run build` (typecheck app + tests, production build) ✅ · `npm run test:unit` ✅ · `npm run test:e2e` ✅

## Result

| Suite | Covers | Runs | Result |
| --- | --- | --- | --- |
| `src/lib/storage.test.ts` | Backup round trip of a full data set (every field), schema 1 → 2 conversion, 12 kinds of invalid files, malformed records skipped, owner mismatch, fingerprint | 29 | 29 passed |
| `src/lib/persistence.test.ts` | New install → IndexedDB; old data stays in localStorage; no IndexedDB → localStorage; damaged data reported; IndexedDB failing → error + no saving; missing record → spare copy; storage full keeps old data; move: success, no IndexedDB, copy mismatch; delete old copy; usage | 14 | 14 passed |
| `src/lib/backup.test.ts` | Reminder rules (no data, no change, change, once a day, Bible position ignored), state storage robustness | 7 | 7 passed |
| `e2e/smoke.spec.ts` | All 21 routes, empty data + sample data in dark theme | 84 | 84 passed |
| `e2e/backup.spec.ts` | See below | 36 | 36 passed (also 2× repeated: 72/72) |
| `e2e/fitness.spec.ts` | Dashboard, Workouts, Weight, Profile, BMI, Settings | 152 | 152 passed |
| `e2e/food-health.spec.ts` | Diary, Lookup, Meal Planner, Medicine, Fasting, Cycle, Diet Guide | 102 | 102 passed |
| `e2e/parenting-spiritual.spec.ts` | Children, Development, Immunization, Growth, Bible, Readings, Prayers, Rosary | 64 | 64 passed |
| **Total** | | **488** | **488 passed** |

Fitness has 4 runs fewer than in v1.0.0: the water-target and water-tracker tests were replaced by one "water reminder, nothing logged" test.

### Backup / restore cases (`e2e/backup.spec.ts`, desktop + phone)
Positive:
- **Back up now** downloads a file whose `data` equals the stored data exactly; the file has `appVersion` and `schemaVersion`.
- Full cycle: back up → **Delete all data** → restore → data identical, still there after reload.
- Restore over existing data downloads `lifeplan-before-restore-*.json` (equal to the old data) first; **Undo** brings the old data back exactly.
- Unticking the safety copy → no download.
- Schema 1 backup (with the old water log) restores; water dropped, owner id added.
- Moving old localStorage data to IndexedDB: identical after the move and after reload; the spare copy can be deleted and the data stays.
- Old schema 1 data still in localStorage opens and gets an owner id.
- Two open tabs: deleting in one tab updates the other.

Negative:
- Empty file, text file, truncated backup, another app's JSON, backup from a newer version → clear message, no dialog, data unchanged.
- Someone else's backup (different name/owner) → red warning; **Cancel** keeps the data unchanged.
- Someone else's backup confirmed → everything replaced, nothing mixed (no merge).

Reminder:
- Not shown on a fresh install without data.
- Shown with data size when there are changes; **Later** hides it for the rest of the day (also after reload / other pages).
- **Back up now** in the reminder downloads the full backup; the next day, with no changes, it does not show.

## Bugs
Fixed (from the v1.0.0 baseline; each now has a passing regression test):
1. Profile accepted a future birth date. 2. Weight log accepted a future date. 3. Workout log accepted negative calories.
4. Workout log accepted a future date. 5. Custom food accepted negative protein/carbs/fat. 6. Readings: impossible URL date.
7. Accessibility: option-button fields renamed their first option.

Found and fixed during this version:
- Backup validation accepted impossible dates such as `2026-13-45` in records (now a shared `isDateKey` in `lib/date.ts`).
- Settings showed "1% of 10 GB" for 31 KB of data; now "under 1%".

Test-only issues fixed (not app bugs): a fasting test could fail when a minute ticked over mid-test; parallel test
servers shared one Vite cache (two React copies) — each test server now has its own cache.

## Screenshots (phone)
| Daily backup reminder (light) | Data & Settings (dark) |
| --- | --- |
| ![reminder](reminder-light.webp) | ![settings](settings-dark.webp) |

## Not covered automatically
- Phone share sheet (Web Share with files): headless Chromium cannot share, so tests cover the download path.
  Note: Chrome on Android does not allow sharing `.json` files, so there the backup downloads; iPhone Safari opens the share sheet.
- Real Safari/WebKit (incl. the iPhone 7-day storage rule hint), real storage-full conditions in a browser (covered by unit tests with a simulated quota).
