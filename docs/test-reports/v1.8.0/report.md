# Test report — v1.8.0

- **Date:** 2026-12-20
- **Commit:** see the v1.8.0 commit on branch `claude/epic-wozniak-4bxjp1` (base `400f2ae`)
- **Scope:** new Home module with the Electricity page (cost per appliance, PLN tariff, plug check, low-reading hint,
  example water heater), `home` data field. See `CHANGELOG.md`.
- **Checks:** `npm run build` ✅ · `npm run typecheck` ✅ · unit ✅ · e2e ✅ · offline ✅

## Result

| Suite | Runs | Result |
| --- | --- | --- |
| Unit tests (8 files) | 145 | 145 passed |
| ↳ `src/lib/electricity.test.ts` (new) | 17 | 17 passed |
| `e2e/home.spec.ts` (new, desktop + phone) | 14 | 14 passed |
| `e2e/smoke.spec.ts` (+ `/home/electricity`, empty and sample data in dark theme) | — | passed |
| Full e2e run | 596 | 595 passed, 1 skipped by design (phone-only navigation test on desktop) |
| `e2e-pwa/offline.spec.ts` (production build, phone) | 3 | 3 passed |

### Bugs found and fixed
- The "more kWh than running non-stop" check refused exactly the maximum (2,4 kW × 24 h = 57,6 kWh is 57,5999… in
  floating point). Fixed with a tiny tolerance; the unit test asserts the boundary is accepted.

No bugs left open.

### New cases
Unit (`lib/electricity.ts`): Q4 2026 tariffs and default; own rate (set / not set); example water heater (Rp 234,56 a
day, ≈ Rp 7.134 a month, ≈ Rp 85.614 a year, 0,4 kWh per 10-minute shower, ≈ 4 minutes a day); minutes-a-day kWh;
totals and zero rate; plug check (2.400 W on 16 A = 68% OK; 3.300 W tight; 4.500 W on 16 A and 2.400 W on 10 A over;
exactly 80% OK; wall socket none); low-reading hint; validation (missing fields, out of range, whole days, non-stop
limit); draft ↔ appliance round trip; `normalizeHome` defaults, drops broken appliances, repairs bad optional fields.
Backup round trip covers `home` through `src/test/fullData.ts`.

E2E (Home · Electricity):
- Module picker → Home opens Electricity with the Home accent.
- Empty page → Add example: costs, per use, "Plug OK 10,9 A of 16 A (68%)", totals, saved data; example button hides.
- Add by minutes a day (name trimmed): Rp 433 a day, totals Rp 668, saved fields, kept after reload.
- Invalid form: empty fields, 40.000 W, kWh above running non-stop, 1,5 days → errors; Save does nothing; Cancel saves
  nothing.
- Warnings: overloaded, near the limit, under a minute a day.
- Edit keeps the id (minutes and plug rating changed); delete: Cancel keeps, Delete removes.
- Tariff: 3.500 VA changes costs; own rate required, out of range refused, Rp 2.000 saved and kept after reload.

Screenshot: `electricity-phone.webp` (Pixel 7, sample data).

## Not covered automatically
Real phones and Safari; whether a real smart plug's reading is accurate; PLN rate changes after Dec 2026 (rates are
static data with a date; the page tells users to check PLN Mobile).
