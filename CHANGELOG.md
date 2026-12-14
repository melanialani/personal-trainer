# Changelog

Versions follow `MAJOR.MINOR.PATCH` (package.json `version`, shown in Data & Settings and in backup files).
Each release has a test report in `docs/test-reports/v<version>/`.

## 1.4.0 — 2026-12-14
### Finance (new module)
- **Savings Simulator**: monthly income × savings %, money already saved, yearly return (presets from cash 0% to
  gold 7%), yearly raise, inflation and years. Results update as you type: saved per month, balance after N years,
  value in today's money, growth from returns, chart, "if you save 10–50%" table (Use to switch), year by year,
  50/30/20 budget and how long filling the emergency fund takes.
- **Emergency Fund**: recommended 3 / 6 / 12 months of expenses (two incomes / one income or dependents / irregular
  income) or a custom target; progress, still needed, months to full, and where to keep it (cash at home ± 2 weeks,
  bank ± 1 month, rest in a money market fund / deposit).
- **Gold**: log digital and physical purchases; total grams, average price, value at today's buyback price, gain/loss,
  a hint to print digital gold from 5 g.
- **Finance Guide** (Indonesian): Indonesia outlook, cash at home, emergency fund, savings rate, where to keep money
  (savings, deposit, money market fund, retail bonds, LPS), gold, digital vs physical gold, investment scams.
- Money in Indonesian format (Rp 1.250.000, 4,5%) with dots appearing while typing; required fields marked with a red *.
- Finance data is part of the backup (`finance`; older backups get the defaults). Sample data includes finance examples.
### Fixes
- Dev builds: a Bible link (`#/bible?ref=…`) opened on a fresh page load sometimes showed the last-read chapter
  instead of the passage. React StrictMode reads the data twice on start-up, and the discarded read could land after
  the change and overwrite it; it is now ignored. The published site (no StrictMode) was not affected.

## 1.3.0 — 2026-11-28
### Journal (new module)
- **Today**: one page per day with mood (5 faces) and feelings; period Yes/No, flow and PMS symptoms; weight; writing
  prompts taken word for word from the night prayer "Doa Malam: Bicara dengan Tuhan" plus "what happened",
  reflection, sins of the day, what I can improve, "Permohonanku hari ini" and "what I need to remember";
  commitments with a date that stay listed until ticked off. Saves itself as you type.
- **Voice typing** on every question (Web Speech API, Indonesian).
- **Pray it**: the night prayer filled with the day's answers and request.
- **Questions**: hide the prompts you do not use.
- **Calendar & History**: the calendar shared with Cycle (period days and moods on both), search, open commitments.
- Period days marked in the journal go to the Cycle log and weight goes to the Weight log (one source each).
- Journal data is part of the backup (`journal`, `journalPrefs`; older backups get empty defaults).

## 1.2.0 — 2026-11-28
### Navigation
- Home is a **module picker** (Fitness, Food & Diet, Health, Parenting, Spiritual Guide) with "Continue where you
  left off". Inside a module only its own pages are in the menu: phone bottom bar, desktop sidebar. The phone header no
  longer holds a second menu, only "Modules", the module name, Settings and theme.
- Groups regrouped: Fasting and Diet Guide moved to Food & Diet; Cycle and Medicine form Health. The dashboard moved
  to `#/dashboard`.
- **Back button returns to the exact previous view**: medicine / prayer / saint / exercise / verse-topic / food details,
  page tabs, searches and filters now have their own URL. Back closes a detail and leaves the list where it was;
  leaving a page and coming back restores its scroll position, search and filters. Details can be shared as links.
- Navigation renders synchronously, so search boxes kept in the URL never lag behind typing.

## 1.1.0 — 2026-11-28
### Storage & backup
- New installs keep data in IndexedDB (much larger than the ~5 MB localStorage). Existing users get
  **Move data to the larger storage** in Data & Settings: the data is copied, read back and compared, and only then
  switched over; the old copy stays as a spare until **Delete old copy**.
- Restore is now **replace only** (merge removed). Before replacing, a copy of the current data downloads
  (on by default), the backup is saved before it is shown (a failed save changes nothing), and the toast offers **Undo**.
- Warning when a backup seems to belong to someone else (different profile name or owner id).
- Backup files now carry `appVersion` and `schemaVersion`; backups from a newer version are refused with a clear message.
  Damaged, empty, truncated or foreign files are rejected without touching the data; malformed records are skipped.
- Daily backup reminder (first page of the day, only when something changed since the last backup on this device),
  with data size and storage use. **Back up now** opens the phone share sheet when supported, else downloads.
- Storage usage meter, "protect from automatic cleanup" (`navigator.storage.persist`), open tabs stay in sync.
### Changes
- Water logging and the water target are removed (by request); a **Drink water** reminder card replaces the tracker.
  Old data and backups with water entries still load (the entries are dropped).
### Fixes (found by the v1.0.0 baseline tests)
- Profile: birth date in the future is rejected.
- Weight log and workout log: dates in the future are rejected; negative calories burned are rejected.
- Custom food: negative protein, carbs and fat are rejected.
- Daily readings: an impossible date in the URL (e.g. `2026-13-45`) falls back to today.
- Accessibility: option-button fields (meal, goal, sex, effort…) are labelled groups, so each option keeps its own name.
### Tests
- Vitest unit tests and Playwright end-to-end tests (desktop + phone) for every page and action. `npm test`.

## 1.0.0
- Baseline before versioning (commit `092d816`). Test report: `docs/test-reports/v1.0.0/`.
