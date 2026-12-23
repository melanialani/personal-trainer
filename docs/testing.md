# Testing

Run everything with `npm test` (unit, end-to-end, then PWA/offline tests). Run it after **every** change, before committing.

| Command | What |
| --- | --- |
| `npm run typecheck` | TypeScript (app + tests) |
| `npm run test:unit` | Vitest: logic in `src/lib` (`*.test.ts` next to the file) |
| `npm run test:e2e` | Playwright: the real app in Chromium, desktop (1280×860) and phone (Pixel 7) |
| `npm run test:pwa` | Playwright on the production build (`vite build` + `vite preview`, port `E2E_PWA_PORT`, default 4018): manifest, offline navigation, Bible offline (`e2e-pwa/`) |
| `npx playwright test e2e/backup.spec.ts` | one file; add `-g "name"` for one test |

The e2e web server runs Vite on port `E2E_PORT` (default 4017) with its own dependency cache
(`node_modules/.vite-e2e-<port>`), so parallel runs never mix two React copies. Results land in `test-output/` (ignored).

## What must be tested
- **Every page and every action**, positive and negative: valid input saves; invalid / empty / out-of-range input shows
  an error and saves nothing; Cancel in a confirm dialog keeps the data; Delete removes it.
- Every test ends with `expect(errors).toEqual([])` (no page error, no console error; see `e2e/fixtures.ts`).
- Check the visible result and, where it matters, the saved data with `readStoredData(page)` (works for both
  IndexedDB and localStorage) or `waitForSave(page, check)`.
- **Backup / restore**: any new `AppData` field must survive the round trip (`src/lib/storage.test.ts` builds a full
  data set in `src/test/fullData.ts` — add the new field there) and get a default in `normalizeData`.
- A bug found by a test: keep the test asserting the correct behavior; if it cannot be fixed in the same change,
  mark it `test.fail()` with a `// BUG:` note and list it in the report. Never delete or skip a test to get green.

## Files
- `e2e/fixtures.ts`: `test` (error collector; the daily backup reminder is off unless `test.use({ showBackupReminder: true })`),
  `ROUTES`, `go`, `loadSampleData`, `readStoredData`, `waitForSave`.
- **No internet in e2e tests**: the `test` fixture aborts every request to a host other than the local dev server (APIs,
  fonts, photos), so a run gives the same result online and offline. Mock an answer with `page.route(...)` (it wins over
  the block); a context made with `browser.newContext()` must call `blockExternalRequests(context)` itself.
- `e2e/smoke.spec.ts`: every route renders (empty data; sample data in dark theme).
- `e2e/backup.spec.ts`, `e2e/navigation.spec.ts` (module picker, Back button, scroll), `e2e/journal.spec.ts`,
  `e2e/fitness.spec.ts`, `e2e/food-health.spec.ts`, `e2e/finance.spec.ts`, `e2e/home.spec.ts`, `e2e/parenting-spiritual.spec.ts` (+ `helpers-*.ts`).
- Voice typing is tested with a fake `webkitSpeechRecognition` (`addInitScript`); a real microphone is not.
- Seeding old-style data: write `fitplan:data` to localStorage **before** the app loads (`addInitScript`) or after it
  finished loading and remove `fitplan:storage`, then reload.

## Releases and reports
1. Bump `version` in `package.json` (`npm version <x.y.z> --no-git-tag-version`) and add a `CHANGELOG.md` entry.
2. Run `npm run build` and `npm test`.
3. Write `docs/test-reports/v<x.y.z>/report.md`: date, commit, suites with run/pass counts, bugs found and fixed,
   what is not covered. Add a few key screenshots (phone, compressed PNG/WebP, < 300 KB each) only when the UI changed.

## Not covered automatically
Real phones, Safari/WebKit, the phone share sheet, the microphone (voice dictation), Open Food Facts and the world
gold price (blocked; mocked where a test needs an answer), the "new version" prompt after a real deploy, installing to a home screen.
