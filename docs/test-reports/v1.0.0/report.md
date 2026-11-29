# Test report — v1.0.0 (baseline)

- **Date:** 2026-11-28
- **Code:** commit `092d816` (the app before this round of changes), plus the test setup from `b8d9a1a`
- **Purpose:** find bugs that already existed *before* any change, so that later bugs can be told apart from old ones.
- **How to run:** `npm test` (Vitest + Playwright). See `docs/testing.md`.

## Result

| Suite | What it covers | Runs (desktop + phone) | Result |
| --- | --- | --- | --- |
| `e2e/smoke.spec.ts` | All 21 routes render with no data, and with sample data in dark theme, with no page error or console error | 84 | 84 passed |
| `e2e/fitness.spec.ts` | Dashboard, Workouts, Weight, Profile, BMI, Settings (theme, sample data, delete all): every action, valid and invalid input | 156 | 148 passed + 8 known-bug runs |
| `e2e/food-health.spec.ts` | Food Diary, Calorie Lookup, Meal Planner, Medicine, Fasting, Cycle, Diet Guide | 102 | 98 passed + 4 known-bug runs |
| `e2e/parenting-spiritual.spec.ts` | Children, Development, Immunization, Growth, Bible, Daily Readings, Prayers, Rosary | 64 | 62 passed + 2 known-bug runs |
| **Total** | | **406** | **392 passed, 14 known-bug runs (7 bugs × 2 screens)** |

"Known-bug" tests assert the *correct* behavior and are marked `test.fail()`; they fail as expected until the bug is fixed.

## Bugs found (existed before this round)

| # | Page | Bug | Steps | Where |
| --- | --- | --- | --- | --- |
| 1 | Profile | A birth date in the future is accepted (negative age) | Profile → fill the form → birth date next year → Save | `features/profile/profileDraft.ts` (`validateDraft`) |
| 2 | Weight | A weigh-in can be dated in the future | Weight → Log weight → type a date 5 days ahead → Save | `features/weight/WeightEntryModal.tsx` (`isValid`) |
| 3 | Workouts | Negative "Calories burned" is saved and lowers the day's total | Workouts → Log activity → calories −200 → Save | `features/workouts/WorkoutLogModal.tsx` (`isValid`) |
| 4 | Workouts | A workout can be dated in the future | Same dialog → date 3 days ahead → Save | same |
| 5 | Calorie Lookup | Custom food accepts negative protein / carbs / fat | Lookup → Custom food → protein −20 → Save | `features/foods/CustomFoodModal.tsx` |
| 6 | Daily Readings | An impossible date in the URL (`?date=2026-13-45`) shows 14 Feb 2027 and "Hari undefined dalam Oktaf Natal" | Open `#/readings?date=2026-13-45` | `features/readings/DailyReadingsPage.tsx` (`isValidDate`) |
| 7 | All forms (accessibility) | A field whose control is a row of option buttons wraps them in `<label>`, so screen readers read the first option as the field name ("Breakfast" is read as "Meal") | Any option-button field, e.g. Diary → Add → Meal | `shared/components/FormFields.tsx` (`Field`) |

All seven are fixed in v1.1.0 (see `../v1.1.0/report.md`).

## Not covered by automated tests
- Real phones and Safari/WebKit: tests run in Chromium only (desktop 1280×860 and Pixel 7 emulation).
- Open Food Facts online search: mocked (no internet in the test sandbox).
- Hot-linked exercise photos and fonts: blocked in the sandbox; their load errors are ignored.
