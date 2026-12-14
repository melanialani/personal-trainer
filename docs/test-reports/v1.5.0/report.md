# Test report — v1.5.0

- **Date:** 2026-12-14
- **Commit:** see the v1.5.0 commit on `main` (base `91a19a2`)
- **Scope:** world gold price on the Gold page, pages loaded on demand, offline / installable app (PWA), app icons.
  See `CHANGELOG.md`.
- **Checks:** `npm run build` ✅ · `npm run typecheck` ✅ · unit ✅ · e2e ✅ except one rare load timeout (see Result) · offline ✅

## Result

| Suite | Runs | Result |
| --- | --- | --- |
| Unit tests (6 files) | 96 | 96 passed |
| ↳ `src/lib/goldPrice.test.ts` (new) | 4 | 4 passed |
| `e2e/finance.spec.ts` (desktop + phone, +2 world-price tests) | 24 | 24 passed |
| `e2e-pwa/offline.spec.ts` (new, production build, phone) | 3 | 3 passed |
| Full e2e run (before the `go()` wait change) | 554 | 546 passed, 7 failed, 1 skipped by design |
| ↳ rerun of the 7 failures | 7 | 7 passed |
| Final full e2e run (after the wait change) | 554 | 552 passed, 1 failed, 1 skipped by design |
| ↳ the failed test (`backup.spec.ts:145`, 5 cases) `--repeat-each=3` | 30 | 30 passed |

The one failure in the final run: the very first page of a fresh test (`/settings`) did not appear within 15 s, once in
554 tests. It passed 30 of 30 repeats. Load timeouts like this also happened in both v1.4.0 full runs, before pages
were split, so the split did not cause them. Not solved yet: the cause is not known (dev server or browser start-up
under load).

All 7 failures in the first full run were a page not appearing within 5 s right after opening or reloading it
(`e2e/fixtures.ts` `go()`), the same symptom seen in both v1.4.0 full runs. With pages split into chunks, the dev
server compiles each chunk on its first request, which can take longer under 4 parallel workers. `go()` now waits up
to 15 s for the page to appear. Only the wait changed; every check is the same.

### New cases
World gold price (Finance · Gold, sources mocked):
- 3.110,34768 USD/oz × 20.000 ÷ 31,1034768 g → **≈ Rp 2.000.000 / g**; sources shown.
- **Use as today's price** sets the buyback price and date (saved); Worth today follows (3 g → Rp 6.000.000).
- Reopening within the hour uses the cached price (no new request); Refresh fetches again.
- Negative: both services answer 503 → friendly message, no price; manual Update price still saves; Refresh after
  the service is back shows the price and removes the message.
- Unit: conversion, combining both sources, HTTP error / network error / unexpected data (price not a number, IDR
  missing) all rejected, cache freshness (59 min fresh, 61 min stale), broken cache ignored.

Offline / PWA (production build on `vite preview`, Pixel 7):
- Manifest linked at `/personal-trainer/manifest.webmanifest`: name, start URL and scope `/personal-trainer/`,
  standalone, all icons answer 200, a 512 px maskable icon.
- After one visit, offline: reload shows the module picker; Savings Simulator (never opened before) opens and works;
  Gold shows "Could not load the world price"; Medicine guide opens.
- A Bible chapter read online (Yohanes 3:16) is shown again offline after a reload.

Pages on demand: covered by the whole e2e suite (every route renders through the lazy pages; Back / scroll
restoration tests in `navigation.spec.ts` pass).

## Bundle (gzip)
| | Before (v1.4.0) | After |
| --- | --- | --- |
| Loaded on first visit | ~480 KB (app 309 + charts 112 + React 60) | ~125 KB (app 49 + React 60 + CSS 14) |
| Charts | always | only on pages with a chart |

## Not covered
The "new version is ready" prompt after a real deploy and installing to a home screen (manual check after deploy);
Safari / iOS service-worker behavior; the live gold-api.com / Frankfurter services (mocked in tests; checked by hand
on 2026-12-14: US$3.707/oz, Rp 18.391/US$ → ≈ Rp 2,19 juta/g).
