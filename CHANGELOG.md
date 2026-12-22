# Changelog

Versions follow `MAJOR.MINOR.PATCH` (package.json `version`, shown in Data & Settings and in backup files).
Each release has a test report in `docs/test-reports/v<version>/`.

## 1.8.1 — 2026-12-22
### Food & Diet
- **Diet guide → Kapsul pelangsing herbal**: adds **Kapsul SingMax** (TR253079221: kemuning 250 mg, jati belanda
  150 mg, meniran 50 mg, bangle 50 mg per 500 mg capsule) and a new section **SULEM vs SingMax: apa bedanya?** (same
  store and maker, same four ingredients; different BPOM number, packaging, listed doses, maag/GERD warning and price).
- Guide sections can show **photos** (tap to open full size; captions are searchable). The slimming guide shows the
  SULEM and SingMax product photos and the seller descriptions (`public/guides/slimming/`, cached for offline use).
- No data change.

## 1.8.0 — 2026-12-20
### Home (new module)
- **Electricity** (Home → Electricity): what each appliance costs per day, month and year at your PLN tariff.
  - Enter use as **minutes a day** or as **kWh measured** by a smart plug over a number of days; optional minutes of
    one use (e.g. one shower) shows the cost per use. Add / edit / delete (delete asks first); totals for all
    appliances.
  - **PLN tariff**: power groups with the Oct–Dec 2026 rates (450 VA Rp 415 … 3.500 VA+ Rp 1.699,53; 1.300–2.200 VA
    Rp 1.444,70 by default) or your own rate per kWh. Tax (PPJ) not included; the page says so.
  - **Plug check**: amps = watts ÷ 220 V against the smart plug / extension rating: OK up to 80%, "near its limit" up
    to 100%, "overloaded" above.
  - **Low-reading hint** when a measured appliance runs under a minute a day (hardly used, or the plug misses it).
  - **Add example**: Electrolux EWE241MX instant water heater (2.400 W) on a 16 A smart plug, 57,15 kWh over 352
    days → about Rp 235 a day, Rp 7.134 a month, Rp 578 per 10-minute shower.
- Form refuses empty or out-of-range values and more kWh than the appliance could use running non-stop.
- Data: `home` (default: 1.300–2.200 VA, no appliances; broken entries dropped on load); older data and backups keep
  working.

## 1.7.0 — 2026-12-16
### Finance
- **Invest → My investments** (new tab): record each investment actually bought (date, type, product, app, money put
  in, optional value now with its date, note); add / edit / delete (delete asks first). Tiles for put in, worth now,
  gain / loss and still to buy; **Plan vs what you hold** per type (plan, put in, still to buy, worth now, share now vs
  target, "Over" / "Under" once the whole plan is in and a share is more than 5 points off). Gold logged on the Gold
  page is counted under gold (at the buyback price when set).
- **My plan**: **Split of all three profiles** (share and rupiah for your amount, your profile highlighted, bad year)
  and **Steps for your split** (per part: amount, buy now / monthly over N months / wait for the next retail bond
  offer, how, why, example apps; use an account you already have).
- **Why we suggest this** on every Finance page (Savings Simulator, Emergency Fund, each Invest tab, Gold, Guide): the
  basis for each default and suggestion, e.g. why Bibit is named first and why an existing Bareksa account is enough.
- New guides: "Dari deposito ke investasi: rencana konservatif Rp50 juta" (profile table, plan, 10-year estimate vs
  deposits only, steps) and "Punya RDN tapi tidak dipakai: ada biaya atau pajak?"; the apps overview explains Bibit vs
  Bareksa.
- Data: `finance.holdings` (default empty; broken entries are dropped on load); older data and backups keep working.

## 1.6.0 — 2026-12-16
### Finance
- **Invest** (new page, Finance → Invest) for a sum such as Rp 50 juta that can be split:
  - **My plan**: money now, optional monthly top-up, years, inflation; three ready-made risk profiles
    (Conservative / Moderate / Aggressive) or **My own split** (shares must add up to 100%; otherwise an error and
    nothing is saved). Shows the result after N years, in today's money, the range from pessimistic to optimistic, what
    a bad year could cost, the split with rupiah per instrument and example apps, a chart of three scenarios, and all
    three profiles side by side under every scenario. Scenario choice is kept in the URL; the inputs are saved.
  - **Past 10 years** (end 2016 – Dec 2026): what Rp 10 juta became in gold, IHSG, a deposit (estimated from the BI
    Rate), US dollars, cash and prices; yearly inflation, BI Rate, USD/IDR, IHSG and Antam gold with what happened
    (2018 rupiah, 2020 COVID, 2025 trading halts, the 2026 MSCI / war crash); lessons; 2027–2036 outlook with the
    official forecasts, the return assumptions behind each scenario, risks and opportunities.
  - **Instruments**: deposits, money market / bond / balanced / equity / index funds, retail government bonds (2026
    series and coupons), stocks, gold (physical, Tring!, other digital gold, gold ETFs), crypto, US stocks, P2P lending.
  - **Apps**: Bibit, Bareksa, Stockbit, Ajaib, IPOT / IPOT X, Tring! by Pegadaian (replaced Pegadaian Digital),
    Pluang, Makmur, bank brokers and bank apps — license, products, where the money sits (RDN / custodian bank),
    fees, minimum, who it suits and what to watch out for.
  - **How to start**: order of steps for Rp 50 juta, and step by step for mutual funds, stocks, retail bonds, gold, and
    safety checks (OJK license, AKSes KSEI, red flags).
- Finance Guide includes the new articles (new **Investing** topic; the outlook topic has the 10-year review and the
  2027–2036 projection); "Gambaran ekonomi Indonesia" updated to December 2026 figures.
- Data: `finance.invest` (default Rp 50 juta, 10 years, 3% inflation, Moderate); older data and backups get the default.

## 1.5.0 — 2026-12-14
### Finance
- **World gold price today** on the Gold page: the international spot price in rupiah per gram (gold-api.com ×
  ECB USD→IDR rate via Frankfurter), loaded automatically, cached on the device for an hour, with **Use as today's
  price** and Refresh. A friendly message when offline or the service is busy; manual entry keeps working. Antam /
  Pegadaian prices have no public API, so they are still typed by hand.
### Speed & offline
- **Pages load on demand**: each page is its own file, downloaded when first opened. The first load dropped from
  ~480 KB to ~125 KB (gzip). A page that cannot be downloaded shows a Reload card instead of a blank screen; after a
  deploy an open tab reloads once to fetch the new version.
- **Works offline and installs to the home screen** (PWA): after one visit the app, every page and its images are
  stored on the device; Bible chapters are stored once read. A new version shows "A new version of LifePlan is ready"
  with Reload / Later (never reloads by itself while typing); open tabs check for updates every hour.
- App icons (192, 512, maskable, Apple touch) generated by `scripts/build-icons.mjs`.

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
