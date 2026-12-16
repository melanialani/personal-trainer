# Test report — v1.7.0

- **Date:** 2026-12-16
- **Commit:** see the v1.7.0 commit on `main` (base `39fa74f`)
- **Scope:** Invest → My investments (holdings vs plan, Gold-page gold included), split of all three profiles and steps
  per part on My plan, "Why we suggest this" on every Finance page, two new guides (beginner plan from deposits,
  unused RDN), `finance.holdings` data field. See `CHANGELOG.md`.
- **Checks:** `npm run build` ✅ · `npm run typecheck` ✅ · unit ✅ · e2e ✅ · offline ✅

## Result

| Suite | Runs | Result |
| --- | --- | --- |
| Unit tests (7 files) | 128 | 128 passed |
| ↳ `src/lib/investing.test.ts` (+13) | 32 | 32 passed |
| `e2e/finance.spec.ts` (desktop + phone, +5 tests, guide counts updated) | 44 | 44 passed |
| Full e2e run | 578 | 577 passed, 1 skipped by design (phone-only navigation test on desktop) |
| `e2e-pwa/offline.spec.ts` (production build, phone) | 3 | 3 passed |

No bugs left open. An earlier full run had 2 journal failures caused by editing source files while the dev server
was serving the tests (hot reload mid-test); the journal spec passed 32/32 on its own and the final full run passed
without them.

### New cases
My investments (Finance · Invest · My investments):
- Empty state; Still to buy = Rp 50.000.000. Cancel adds nothing. Save stays disabled for an empty or blank product,
  Rp 0, a future purchase date, or a future value date (each shows its message). Valid purchase (Rp 7.500.000, worth
  Rp 7.600.000) → money market row fully bought, Put in Rp 7.500.000, Gain +Rp 100.000, Still to buy Rp 42.500.000;
  stored fields checked; kept after reload. Editing it to Rp 40 juta shows "Rp 32.500.000 is more than planned in
  Money market" (money parked while waiting for bonds).
- Seeded conservative plan + 3 holdings + 2 Gold-page purchases at buyback Rp 2.100.000: Put in Rp 51.600.000, Worth
  Rp 48.300.000, Gain −Rp 3.300.000, "The whole plan is in", loss notice, Gold-page note; index fund marked "Under"
  (≈ 4% vs 10%), nothing "Over". Edit (value Rp 5 juta) removes "Under"; delete asks first (Cancel keeps, Delete
  removes); Gold-page purchases untouched.
- My plan: split of all profiles (money market 30% = Rp 15.000.000 / Rp 2.500.000 aggressive; bad year −9%); steps
  for Moderate (5 parts, buy now / wait for bonds / Rp 750.000 × 10 months / Rp 2.500.000 × 6 months), Conservative
  (4 parts, gold Rp 500.000 × 10); link to My investments and Back.
- "Why we suggest this" on all 10 Finance views (Simulator, Emergency, each Invest tab, Gold, Guide): closed by
  default, opens on tap, shows the page's reason and sources.
- New guides on How to start and found by searching "RDN" in the Finance Guide (26 guides; Investing 16).
- Unit: guide figures stay true (conservative Rp 50 juta ≈ 70 / 87 / 106 juta; all money market ≈ 64 / 72 / 80 juta;
  bad year Rp 4,5 juta); entry plan per profile, 0% parts left out; holdings summary (per type, value fallback, no
  negative still-to-buy, over-plan sum, Gold-page gold at buyback or cost); holding validation (positive and 9
  negative cases); stored holdings normalised (broken entries dropped, optional fields repaired, missing → []).
- Backup: `finance.holdings` is in `src/test/fullData.ts`, so the backup / restore round-trip tests cover it.

Screenshots (phone): `invest-holdings.png`, `invest-steps.png`, `invest-apps-why.png`.

## Not covered automatically
- Content accuracy of the reasons and RDN guide: from official pages and news found by web search on 16 Dec 2026
  (BCA and CIMB Niaga RDN pages, Pluang FAQ, Pasardana, Bisnis; listed in the `investGuides.ts` header). Permata RDN
  (Ajaib) fees / interest were not found on an official page; the guide says to ask Ajaib.
- Profile percentages and scenario returns are the app's own judgment / estimates and are labeled so.
- Real phones, Safari/WebKit.
