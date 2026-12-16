# Test report — v1.6.0

- **Date:** 2026-12-16
- **Commit:** see the v1.6.0 commit on `main` (base `279e34c`)
- **Scope:** new Finance → Invest page (planner with three risk profiles / own split and three scenarios, past 10
  years, instruments, apps, how to start), investing articles in the Finance Guide, refreshed outlook article,
  `finance.invest` data field. See `CHANGELOG.md`.
- **Checks:** `npm run build` ✅ · `npm run typecheck` ✅ · unit ✅ · e2e ✅ · offline ✅

## Result

| Suite | Runs | Result |
| --- | --- | --- |
| Unit tests (7 files) | 115 | 115 passed |
| ↳ `src/lib/investing.test.ts` (new) | 19 | 19 passed |
| `e2e/finance.spec.ts` (desktop + phone, +5 Invest tests, guide test extended) | 34 | 34 passed |
| Full e2e run | 568 | 567 passed, 1 skipped by design (phone-only navigation test on desktop) |
| `e2e-pwa/offline.spec.ts` (production build, phone) | 3 | 3 passed |

No failures, no flaky reruns needed. No bugs left open.

### New cases
Planner (Finance · Invest):
- Defaults: Rp 50.000.000, Moderate, 10 years → **Rp 97.124.702** (base). Conservative → **Rp 87.248.776**; the
  comparison table marks the current row; **Use Aggressive** in the table switches the profile; kept after reload.
- Own split: 100% money market + the other defaults → "The shares add up to 185%; make them 100%"; an empty share →
  "Enter 0 to 100"; the saved split stays unchanged until the total is 100%. 100% money market, 1 year →
  **Rp 51.875.000** (3,75% base) and **Rp 51.250.000** after choosing Pessimistic (2,5%, `?scenario=pessimistic`); the
  comparison table gets a 4th row for the own split.
- Negative: empty amount, Rp 50.000 (below Rp 100.000), 0 years, 45% inflation → errors, results and saved data
  unchanged. Valid Rp 20 juta + Rp 1 juta/month for 2 years → put in **Rp 44.000.000**.
- Tabs: Past 10 years (Rp 10 juta tiles, outlook article), Instruments, Apps (Tring!, Stockbit), How to start; Back
  steps through the tabs to the plan.
- Emergency fund link: expenses Rp 5 juta, Rp 5 juta saved → "You still need Rp 10.000.000"; link opens the page.
- Finance Guide: 24 guides; the Investing topic shows 14.
- Unit: profiles add up to 100% and get riskier in order; returns pessimistic ≤ base ≤ optimistic; history years have
  no gaps; 100% in one instrument grows at exactly its return; top-ups, inflation, parts add up to the total; blended
  return; Rp 10 juta history (cash constant, gold follows the price); validation messages; stored data normalised
  (missing → defaults, broken values and a split not totalling 100% → defaults).
- Backup: `finance.invest` is in `src/test/fullData.ts`, so the backup / restore round-trip tests cover it.

Screenshots (phone): `invest-plan.png`, `invest-history.png`.

## Not covered automatically
- Content accuracy: figures come from news coverage of official releases (BPS, BI, IDX, Antam, LPS, Kemenkeu, OJK)
  found by web search on 16 Dec 2026; source pages could not be opened from the test environment. Sources are listed
  in the headers of `src/data/investing.ts`, `investApps.ts` and `investGuides.ts`. Rough or unconfirmed figures are
  marked "±" or "cek di aplikasi". Fees and app details change often.
- Scenario returns are the app's own estimates, not forecasts.
- Real phones, Safari/WebKit.
