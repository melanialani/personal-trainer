# Test report — v1.2.0

- **Date:** 2026-11-28
- **Scope:** module picker and one menu per module; Back button returns to the exact previous view (URL-addressed
  details, tabs, searches, filters; scroll restoration). See `CHANGELOG.md`.
- **Checks:** `npm run build` ✅ · `npm run test:unit` ✅ (49/49) · `npm run test:e2e` ✅

## Result

| Suite | Runs (desktop + phone) | Result |
| --- | --- | --- |
| Unit tests (`src/lib/*.test.ts`) | 49 | 49 passed |
| `e2e/smoke.spec.ts` (22 routes incl. `/` picker and `/dashboard`) | 88 | 88 passed |
| `e2e/navigation.spec.ts` (new) | 31 (1 phone-only test skipped on desktop) | 31 passed |
| `e2e/backup.spec.ts` | 36 | 36 passed |
| `e2e/fitness.spec.ts` | 152 | 152 passed |
| `e2e/food-health.spec.ts` | 102 | 102 passed |
| `e2e/parenting-spiritual.spec.ts` | 64 | 64 passed |
| **Total e2e** | **473** | **473 passed** |

### Navigation cases (`e2e/navigation.spec.ts`)
Positive:
- Home lists all 5 modules; opening Health shows only Cycle and Medicine in the menu (phone bottom bar / desktop sidebar).
- Phone: the header has only "Modules" + module name (no second menu); the bottom bar has the module's 5 pages; the picker has no bottom bar.
- "Continue where you left off" shows the last module and page; a module reopens on its last page.
- Greeting by name; `/dashboard` shows the dashboard.
- **Ranitidine** (the example from the request): scroll to Ranitidine, open "How to use, dose & interactions" →
  URL `?med=ranitidine`; **Back** closes it, the URL is `#/medicine` again and the scroll position is the same (±2 px);
  Forward reopens it.
- Closing with × also keeps the position; Back then leaves the page.
- A related medicine inside the details replaces it; one Back closes the details.
- A shared link `#/medicine?med=ranitidine` opens the details; closing stays on the page.
- Leaving through the menu and coming back with Back restores the old scroll position; new pages open at the top.
- Tabs: Back steps through the previous tabs.
- Search survives leaving and returning; typing does not add history entries (one Back leaves the page).
- Prayer, verse-topic and saint details close with Back.

Negative:
- Unknown route → module picker. Unknown `?med=` id → no modal, no error. Unknown `?tab=` → default tab (existing tests).
- A typed address opens at the top even after another typed address was scrolled (found bug, below).

## Bugs found and fixed during this version
1. **Scroll carried over between typed addresses**: entries created outside the app (first load, a typed or bookmarked
   address) all share react-router's key `default`, so a page opened that way inherited the previous one's scroll
   position. Positions for such entries are now kept per address.
2. **Search box could lag / two changes overwrote each other**: react-router v7 renders navigation in a React
   transition and its functional query setter receives the query from the last render, so "Clear search & filters"
   kept the search text and a fast assertion saw stale results. Fixed with `HashRouter useTransitions={false}` and
   hooks that read the live query.

Expected behavior changes reflected in older tests: the dashboard moved from `#/` to `#/dashboard`; the default tab is
no longer written to the URL (`#/medicine` instead of `?tab=medicines`).

## Screenshots
| Module picker (phone, light) | Health module (phone, dark) |
| --- | --- |
| ![picker](picker-light.webp) | ![medicine](medicine-dark.webp) |

Desktop: sidebar shows only the current module.

![desktop](desktop-medicine.webp)

## Not covered automatically
- Real phone hardware Back button (Android) and iOS swipe-back: tests use the browser's history Back, which is what
  those gestures trigger.
- Safari/WebKit scroll restoration timing.
