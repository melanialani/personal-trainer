# Architecture notes

## Features (routes)
| Route | Folder | What it does |
| --- | --- | --- |
| `/` | `features/home` | Module picker: pick a module, continue where you left off |
| `/dashboard` | `features/dashboard` | Welcome screen (no profile) or daily overview: calories ring, today's workout, weight, 7-day calories, drink-water reminder, today's menu |
| `/diary` | `features/diary` | Food log per meal and date, copy from previous day, drink-water reminder, exercise summary |
| `/lookup` | `features/lookup` | Calorie lookup: built-in DB, Open Food Facts search/barcode, custom foods, "time to burn it off" |
| `/meal-plan` | `features/meal-plan` | 7-day plan generated from `data/mealTemplates.ts`, swap meal, log to diary, shopping list |
| `/workouts` | `features/workouts` | Weekly plan from `lib/workoutGenerator.ts`, activity log + chart, exercise library |
| `/weight` | `features/weight` | Weigh-ins, 7-day moving average chart, trend, goal progress, weekly averages (weeks with a period start are tagged) |
| `/medicine` | `features/medicine` | Medicine guide: search + filters (symptom, group, ingredient, form, meal timing, availability, children, pregnancy), detail modal with dose/interactions, symptom → ingredient guides, care guides |
| `/fasting` | `features/fasting` | Intermittent fasting timer (presets 12:12 … OMAD), past-fast log, 7-day summary (count, average, on target, streak, binge flags), OMAD / binge / late-period notices |
| `/cycle` | `features/cycle` | Period log, month calendar (logged, estimated end, predicted), cycle day, next period, average cycle/period, ACOG/FIGO flags |
| `/diet-guide` | `features/diet` | Diet guides from `data/dietGuides.ts` (water vs fat, plateau, IF, OMAD, water before meals, drinks, psyllium, protein milk, slimming herbs, late period) with topic chips and search |
| `/journal` | `features/journal` | Journal page per day (`?date=`): mood + feelings, period Yes/No + flow + PMS symptoms, weight, writing prompts with voice typing, commitments, "Pray it" (night prayer filled with the answers), question settings |
| `/journal/history` | `features/journal` | Calendar shared with Cycle (period days + moods), searchable list of pages, open commitments |
| `/children` | `features/parenting` | Children list (add/edit/delete), per-child summary: stage, vaccines due, vitamin A / deworming, growth status |
| `/development` | `features/parenting` | Stage picker 0–18 years: CDC milestones checklist (ticked per child), red flags, parenting guide (focus, daily life, tips, do & don't + why, sleep/screen/food) |
| `/immunization` | `features/parenting` | IDAI 2024 vaccine schedule 0–18 years with per-dose status and dates; vitamin K, vitamin A rounds, deworming, iron, vitamin D, routine checks |
| `/growth` | `features/parenting` | Measurements log, WHO chart with SD curves, z-score + Permenkes 2/2020 category, normal ranges table by age/sex |
| `/bible` | `features/bible` | Bible reader (AYT · WEB-C · BSB), version switch keeps the verse, highlights in 5 colors, comments, notes list; "By topic" tab: verses per life situation (`data/verseTopics.ts`), searchable |
| `/readings` | `features/readings` | Daily Mass readings for any date: liturgical day (Indonesian calendar), season, color, Year A/B/C + I/II, readings with text from the bundled Bibles (alternatives as chips, several Masses on Christmas/Easter/…), short reflection, next 7 days; saints of the day (memorials) with life story and what to imitate; "Saints" tab: all saints, searchable, by month |
| `/prayers` | `features/prayers` | Catholic prayers in Indonesian, searchable, by category (rosary-only prayers have no chip; they are opened from the Rosary page). `personal` (Doa Pribadi) holds non-official personal prayers; `……` in their text renders as an empty answer box, and blank lines split stanzas |
| `/rosary` | `features/rosary` | Rosary: today's mysteries by weekday, how to pray, painting + Bible link per mystery |
| `/finance` | `features/finance` | Savings simulator: income × savings % with return, raise, inflation and years → balance, today's money, growth; chart; "if you save 10–50%" table; year by year; 50/30/20 budget; emergency-fund link |
| `/finance/emergency` | `features/finance` | Emergency fund: recommended months (3 / 6 / 12) or custom, target, progress, months to full, where to keep it (cash at home / bank / money market) |
| `/finance/invest` | `features/finance` | Invest (tabs `?tab=`): My plan (sum + top-up split by Conservative / Moderate / Aggressive / own split, three scenarios `?scenario=`, all profiles compared, split of all profiles, steps per part), My investments (holdings vs plan), Past 10 years (Rp 10 juta in gold / IHSG / deposit / USD / cash, yearly table, lessons, 2027–2036 outlook), Instruments, Apps, How to start |
| `/finance/gold` | `features/finance` | Gold purchases (digital / physical) with total grams, average price, value at a hand-entered buyback price, gain/loss |
| `/home/electricity` | `features/home-electricity` | Electricity cost per appliance (minutes a day or kWh measured by a smart plug) at the chosen PLN tariff: per day / month / year / one use, totals, plug check (80% rule), low-reading hint, example water heater |
| `/finance/guide` | `features/finance` | Finance guides from `data/financeGuides.ts` (Indonesia outlook, cash at home, emergency fund, savings rate, where to save, gold, digital vs physical gold, scams, plus the investing articles) with topic chips and search |
| `/bmi` | `features/bmi` | Stand-alone BMI calculator (no profile needed): adult Asia-Pacific + WHO class, healthy weight range; child mode uses WHO BMI-for-age (`lib/growth.ts`) |
| `/profile` | `features/profile` | Body stats, goal, diet & training preferences, live targets preview |
| `/settings` | `features/settings` | Back up now, restore (replace only, safety copy, Undo), storage use + move to IndexedDB, appearance, sample data, delete all, app version |

## Navigation
- `/` is the module picker (`features/home/ModulePickerPage.tsx`): one card per module, plus "Continue where you
  left off". The Fitness dashboard lives at `/dashboard`. Unknown routes redirect to `/`.
- `layout/navItems.ts` defines the modules (`NAV_GROUPS`): Fitness, Food & Diet, Health, Journal, Parenting, Spiritual Guide, Finance, Home.
  The group id is also its `data-accent` color. Keep ≤ 5 pages per module (phone bottom bar).
- Inside a module there is one menu: phone bottom bar (`BottomNav`) / desktop sidebar (`Sidebar`, current module only).
  The phone header (`MobileHeader`) is not a menu: "Modules" (back to the picker), the module name, Settings, theme.
  The picker and Settings have no bottom bar. `layout/useNavGroup.ts` remembers the last page per module and the
  last module in localStorage `fitplan:nav` (per device, not in backups).
- **Back button**: anything that feels like a new screen has its own URL, so the browser Back button returns exactly
  to the previous view. Use the hooks in `shared/hooks/useUrlState.ts`:
  - `useUrlModal(key)` for detail modals (`?med=`, `?prayer=`, `?saint=`, `?exercise=`, `?topic=`, `?food=`, `?pray=`, `?questions=`): opening
    pushes a history entry; × / Back pops it; a modal opened from a shared link closes by removing the query.
  - `useUrlTab(key, tabs, default)` for page tabs (push; the default tab is left out of the URL).
  - `useUrlParam` / `useUrlFilters` for search boxes and filters (replace, so Back leaves the page instead of
    undoing each letter, but returning to the page restores them).
  Form modals (add/edit) stay plain state. `HashRouter useTransitions={false}`: navigation renders synchronously, so
  URL-backed inputs never lag; the hooks read the live query (`latestParams`) so two changes in one click both apply.
- `layout/ScrollRestoration.tsx`: a new page opens at the top; Back/Forward restore that entry's scroll position
  (retrying while late content loads, stopping when the user scrolls); a query-only change keeps the position. Positions
  are kept per history entry in sessionStorage `fitplan:scroll`; `/bible` restores its own verse position.

## Loading & offline
- Every page except the module picker is lazy (`layout/lazyPage.ts`, used in `App.tsx`); `layout/PageBoundary.tsx`
  wraps `<Outlet />` with a placeholder while a chunk loads and a Reload card if it fails. A failed chunk (old tab after
  a deploy) reloads the page once (`fitplan:chunkReload` in sessionStorage guards against loops).
- PWA via `vite-plugin-pwa` (`vite.config.ts`): precaches the build (JS, CSS, HTML, images, icons); Bible JSON and
  Google Fonts are cached at runtime. `layout/UpdatePrompt.tsx` registers the service worker and asks before
  updating. The service worker only exists in production builds; `e2e-pwa/` tests it on `vite preview`.
- Icons in `public/icons/` come from `public/favicon.svg` via `node scripts/build-icons.mjs`.

## Calculations (`src/lib/calc.ts`)
- BMR: Mifflin-St Jeor. TDEE = BMR × activity factor (1.2 – 1.9).
- Lose: deficit = weekly rate × 7700 / 7, capped at 25% of TDEE. Gain: surplus capped at 500 kcal.
- Floor: 1200 kcal (female) / 1500 kcal (male).
- Protein g/kg by macro preset (1.6 / 2.0 / 1.8); fat as share of kcal (30% / 25% / 40%); carbs = remainder.
- BMI uses Asia-Pacific cut-offs (23 overweight, 25 obese).
- Exercise calories: MET × kg × hours.

## Meal planner
Templates are scaled per meal (breakfast 25%, lunch 35%, dinner 30%, snack 10% of target), portions rounded to ¼
serving and clamped 0.5×–2.5×. Diet filtering uses food `tags` (meat, pork, poultry, seafood, egg, dairy, alcohol)
plus the user's excluded keywords.

## Workout planner
- Progression (`lib/trainingProgress.ts`): each level has stages — beginner: Foundation → Building → Consolidating,
  intermediate: Base → Progressing, advanced: Performance. The stage is derived from `workoutLog` (only entries since
  `workout.levelSince`), week by week (Monday start): a week counts when it has ≥ 2 workouts (beginner) / ≥ 3 and fewer
  than half rated "Too hard" (`effort`). Beginners move on after 3 / 3 / 4 counted weeks, intermediates after 6 / 8;
  the last stage then suggests the next level (user confirms; `levelSince` resets). Two empty weeks step back one stage.
- Deconditioned beginners (sedentary job, BMI 30+ or age 60+) start at Foundation, others at Building. Low impact
  (no `isHighImpact` moves) for BMI 35+, age 60+, or deconditioned beginners before Consolidating.
- Days/minutes come from `recommendSchedule` (per stage: 3×20, 3×30, 3×40, 4×45, 4×50, 5×60; weight loss adds a walk
  finisher for beginners, +1 day and +15 min otherwise; sedentary max 4 days; age 60+ or BMI 35+ max 3 days). Users can
  override via "Customize" (`workout.isCustomSchedule`). `assessTrainingForProfile` returns the values actually used.
- Sets/reps/rest by stage and goal (Foundation: 2 × 8–10, 20s holds, 75s rest). Beginners get a standing warm-up and
  cool-down; moves flagged `needsBaseFitness` (push-up, lunges, plank variations) wait until Consolidating.
- Split by days/week (full body → upper/lower → push/pull/legs). Exercise count by session length.
- Equipment is a multi-select list plus `hasMat` (floor work) and `hasFurniture` (chair/table/stairs); an exercise is
  used only if everything it needs is available (`isExerciseAvailable`). "Nothing at all" = standing / wall moves only.
  `minLevel` hides harder moves from lower levels.
- Plans store `stageId` and `isLowImpact`; `planOutdatedReason` prompts an update when the stage changes.
- Exercise photos (start/finish) are hot-linked from free-exercise-db (public domain, `imageId` in `data/exercises.ts`);
  the video button opens a YouTube search.

## Medicine guide
- Data: `data/medicines.ts` (medicines, filter label maps, Indonesian symptom keywords for search) and `data/careGuides.ts`.
  Content is Indonesian; UI labels are English. Filtering/search logic lives in `lib/medicines.ts`.
- Each medicine has adult and child doses, meal timing, interactions, warnings and red flags. Static, read-only:
  nothing is stored in `AppData`.
- Guide sections (`CareGuideSection`) may hold `text`, a `table` and `points`; `CareGuideCard` renders all three and
  search covers table cells. Herbal slimming ingredients are `herbal` group entries (one per ingredient, not per product).
- Tabs: Medicines (one entry per active ingredient), By symptom (`data/symptomGuides.ts`: complaint → ingredients to look
  for on the label, each linking to its medicine entry, plus avoid / self-care / red flags), Care guides. Red-flag lists
  are exported from `medicines.ts` and reused by symptom guides. Every `medicineIds` / `relatedIds` must exist in `MEDICINES`.

## Fasting, Cycle & Diet guide
- Fasting: `AppData.fasting` = `{ targetHours, sessions }`. A session stores local `startAt` / `endAt` strings
  (`YYYY-MM-DDTHH:mm`, no time zone) and `targetHours`; no `endAt` = running. Logic in `lib/fasting.ts`; writes go through
  `features/fasting/useFasting.ts` (`update`). A fast ended in its first minute is dropped.
- Cycle: `AppData.periods` = `PeriodEntry[]` (`date` = first day, optional `endDate`), written with `upsert('periods')`.
  `lib/cycle.ts` averages the last ≤ 6 plausible cycles (15–90 days; default 28 / period 5) and raises flags from
  `data/cycle.ts` (ACOG CO 651, FIGO 2018). Predictions are calendar averages only (no fertile window).
- Diet guides: `data/dietGuides.ts` (Indonesian, sources in the file header), shown by `features/diet/DietGuidePage.tsx`.

## Journal
- Data: `AppData.journal` = `JournalEntry[]` (one per date: `mood` 1–5, `feelings`, `symptoms`, `flow`, `answers`
  prompt id → text, `commitments` with optional `dueDate` / `doneDate`) and `AppData.journalPrefs.hiddenPrompts`.
  Prompt, feeling and symptom ids in `data/journal.ts` are stored in user data: never rename them.
- One source of truth: period days are written to `periods` (`lib/journal.ts` `setPeriodDay`: extend / join / trim
  ranges; a middle day of a logged period is edited on the Cycle page) and weight to `weights` (one per date). Cycle and
  Journal use the same calendar (`features/cycle/CycleCalendar.tsx`, `journal` prop adds the mood emoji).
- `features/journal/useJournalDay.ts` keeps the day as a draft and saves 0.5 s after the last change (and at once when the
  day changes or the page closes); empty pages are not stored (`putEntry`).
- "Pray it" fills the six blanks of the personal prayer `doa-malam-bicara-dengan-tuhan` in `NIGHT_PRAYER_BLANKS` order and
  adds "Permohonanku" before "Amin." (`fillNightPrayer`).
- Voice typing: `shared/hooks/useDictation.ts` (Web Speech API, `id-ID`, needs internet; Chrome/Edge/Safari, not Firefox,
  where the mic button hides) used by `shared/components/DictationTextArea.tsx`. No audio is stored.

## Home (Electricity)
- Data: `AppData.home` (`tariffId`, `customTariff`, `appliances`); defaults and repairs in `normalizeHome`
  (`lib/electricity.ts`). Appliances without a name, valid watts or (for measured use) days are dropped on load.
- Tariffs, plug ratings, the 80% rule, the example appliance and tips in `data/electricity.ts`, with dated sources
  (PLN rates Oct–Dec 2026; Electrolux EWE241MX = 2.400 W). Update the rates and `TARIFFS_AS_OF` when PLN changes them.
- Math in `lib/electricity.ts`: kWh = W ÷ 1000 × hours, or measured kWh ÷ days; month = 365 ÷ 12 days; amps = W ÷ 220.

## Finance
- Data: `AppData.finance` (`simulator`, `emergency` and `invest` inputs, `holdings`, `goldPurchases`, `goldBuybackPrice`, `goldPriceDate`).
- Holdings (Invest → My investments): `summarizeHoldings` / `validateHolding` / `normalizeHolding` in `lib/investing.ts`;
  gold from the Gold page is counted under gold. `entryPlan` gives each part's way in (now / monthly / wait for SBN)
  from `INSTRUMENTS[].entry`.
- "Why we suggest this" (`features/finance/WhyCard.tsx`) on every Finance page, text in `data/financeReasons.ts`.
- Investment planner: math and validation in `lib/investing.ts` (each instrument's part grows at its scenario return,
  compounded monthly, top-ups at month end, no rebalancing; the custom split must total 100%). Instruments, scenario
  returns, risk profiles and the 10-year history in `data/investing.ts`; apps in `data/investApps.ts`; articles in
  `data/investGuides.ts` (also listed in the Finance Guide). The history deposit line is an estimate (BI Rate − 1 pp).
  Money is whole rupiah; inputs out of range are reset to the defaults by `normalizeData`.
- Math in `lib/finance.ts`: monthly deposits at month end, yearly return compounded monthly, income raised once a year,
  "today's money" = balance / (1 + inflation)^years. Validation (`validateSimulator`, `validateEmergency`) also lives there.
- `features/finance/useFinanceForm.ts`: the simulator and emergency forms save every valid change at once (live results);
  an invalid field shows its error and saves nothing, so the results keep the last valid numbers.
- Money is shown in Indonesian format (`formatRupiah`, `formatIdNumber`, `formatPercentId` in `lib/format`); money
  inputs use the shared `MoneyInput` (dots appear while typing). Required fields use `Field required` (red asterisk).
- World gold price (`lib/goldPrice.ts`, `WorldGoldPriceCard`): gold-api.com spot USD/oz × Frankfurter (ECB) USD→IDR
  ÷ 31,1034768 g, cached in `fitplan:goldSpot` for an hour. It is the international price, not Antam / Pegadaian
  (no public API); the user can use it as the buyback estimate or type the real one. Return presets are rough ranges.

## Parenting
- Data: `AppData.parenting` = `{ children: Child[], activeChildId }`. A child holds `measurements`, `vaccines`
  (dose id → date given; repeat doses use `<vaccineId>-repeat-<date>`), `supplements` (log entries) and `milestones`
  (milestone id → date ticked). Ids in `data/vaccines.ts`, `data/childSupplements.ts` and `data/milestones.ts` are stored
  in user data: never rename them. All parenting pages work without a child (reference mode).
- Ages are completed calendar months (`completedMonths` in `lib/date.ts`); schedule logic lives in `lib/child.ts`
  (dose status: done / upcoming / due / late / missed (hard age limit, e.g. rotavirus) / optional (conditional vaccines
  such as JE); vitamin A rounds in February and August; deworming every 6 months).
- Growth: `data/growthStandards.ts` holds WHO LMS parameters per month (0–60 months: WHO Child Growth Standards 2006;
  61–228 months: WHO Growth Reference 2007; weight-for-age only to 120 months). Generated by `scripts/build-growth.py`
  from the official WHO xlsx tables — never hand-edit. `lib/growth.ts` interpolates L/M/S, computes z-scores (with the
  WHO ±3 SD restriction for weight and BMI) and classifies with Permenkes RI 2/2020 categories.
- Sources: vaccines = IDAI 2024 schedule (Sari Pediatri 2025;26(5)); vitamin A = Kemenkes; deworming = Permenkes
  15/2017; iron = IDAI 2011 recommendation; vitamin D = IDAI 2016; milestones = CDC "Learn the Signs. Act Early."
  (2022) and archived CDC Positive Parenting Tips (6–17 years). Content is Indonesian; UI labels English.

## Theme (light / dark)
- `shared/hooks/useTheme.ts` stores `light | dark | system` in localStorage key `fitplan:theme` (per device, not in
  backups) and toggles the `dark` class on `<html>`. An inline script in `index.html` applies it before first paint.
- `index.css` defines semantic tokens (`page`, `surface`, `raised`, `brand-ink`, macro `*-ink`) and, under `.dark`,
  remaps the slate scale and light tints. So `bg-surface` (not `bg-white`) for cards/inputs, and colored text needs a
  `dark:` shade (e.g. `text-brand-700 dark:text-brand-400`). JS/chart colors use CSS variables from `shared/theme.ts`.
- Text must meet WCAG AA (4.5:1) in both themes.

## Colors & UI conventions
- Module accents: each module has a color (Fitness emerald, Food & Diet orange, Health pink, Journal amber,
  Parenting sky, Spiritual violet, Finance teal → gold). `AppLayout` sets `data-accent="<group id>"` on `<html>`; `index.css` remaps the whole
  `brand-*` scale (plus `brand-ink`, `--grad-from/--grad-to`) under it, light and dark. So `brand-*` classes and
  `COLORS.brand*` always mean "this module's color". Sidebar groups and header group pills set their own `data-accent`.
  White text only on `brand-700`/`-800` (≥ 4.5:1 in every accent). Gradients (`bg-accent-gradient`) are for icons
  and decoration, never under text.
- Mixed colors: `shared/tones.ts` (`Tone`, `TONE_TILE`, `TONE_BAR`). `Card` and `StatTile` take a `tone` for their
  icon tile / top strip; give cards and tiles on one page different tones. Meaning colors stay fixed: rose = over /
  danger, amber = warning, emerald = good, growth-chart curves (`GROWTH_COLORS`).
- Type: `font-display` (Plus Jakarta Sans) for page/card titles and big numbers; Inter for body text.
- `PageHeader` shows the page's nav icon automatically (from `findItemByPath`).
- Form modals: footer is always `ModalActions` (Back / Delete on the left in red with a trash icon, then Cancel and
  the primary Save on the right). Read-only modals have no Save.
- Phone keyboard: bottom-pinned bars (bottom nav, Profile save bar) hide while `useKeyboardOpen()` is true (a focused
  text field and a shrunk screen: Chrome/Safari shrink the visual viewport, Firefox on Android the window). Modals size
  themselves to the visible viewport (`useVisualViewport`). Page-level search fields do not autofocus on touch screens.
- No `backdrop-filter` (`backdrop-blur`) on sticky/fixed bars: Firefox on Android paints them as an empty strip.
- The phone header is `position: fixed` (not sticky; `<main>` is padded by its height) and `layout/ScrollRestoration.tsx`
  opens new pages at the top: both avoid Firefox-for-Android leaving a blank strip where its toolbar slid away.
- Extra color layers: `bg-accent-strong` (filled buttons, active pills; white text ≥ 4.5:1), `bg-rainbow` lines on the
  phone header/bottom nav, `TONE_WASH` header/tile washes and `TONE_BORDER` tinted borders (light mode), gradient
  calorie ring and progress bars (`COLORS.brandGradient`). Light page background is a faint pink-lavender.

## Food data
Food names and serving labels are Indonesian; ids are stable English slugs (searchable). Categories stay English (UI).

## Storage & backup
- `lib/persistence.ts` reads/writes the whole `AppData` as JSON text. Mode per device in localStorage `fitplan:storage`:
  `indexeddb` (db `fitplan`, store `kv`, key `data`) or absent = localStorage `fitplan:data`. New installs use IndexedDB
  (falls back to localStorage when unavailable). Moving (`migrateToIndexedDb`) writes, reads back, compares, then flips the
  flag; the localStorage copy stays until "Delete old copy". If IndexedDB cannot be opened, `loadError` is set and the
  store stops saving (so the real data is never overwritten).
- `store/AppDataContext.tsx` loads asynchronously (blank frame until ready), saves after each change in order
  (`saveQueue`), syncs tabs (`BroadcastChannel('fitplan')` / `storage` events), and exposes `storage`, `replaceAll`
  (save first, then show), `migrateStorage`, `deleteLegacyCopy`. Data without `ownerId` gets one on load.
- Backup file: `{ "app": "fitplan", "appVersion", "schemaVersion", "exportedAt": ISO, "data": AppData }`
  (`lib/storage.ts`: `serializeBackup`, `parseBackupFile`, `describeOwnerMismatch`). `SCHEMA_VERSION` 2 dropped
  `water` and `profile.waterTargetMl`; older files are converted by `normalizeData`, newer ones refused.
- `lib/backup.ts`: `deliverBackup` (share sheet on touch devices that can share files, else download),
  `downloadSafetyCopy`, per-device `fitplan:backup` (`lastBackupAt`, `fingerprint`, `lastPromptDay`) and `shouldRemind`.
  `features/backup/BackupReminder.tsx` (rendered by `AppLayout`) shows at most once a day, only when the data fingerprint
  (Bible reading position excluded) differs from the last backup.
- Forms: `Field isGroup` for option-button rows (Segmented), so the label does not rename the first button.

## Spiritual guide (Catholic)
- Bible texts: `public/bible/<version>/<BOOK>.json` (`{ "chapter": [[verse, text], ...] }`), fetched per book on demand
  by `lib/bible.ts` (`loadBook`, cached). Built from eBible.org VPL files by `scripts/build-bible.mjs`, which also
  writes `data/bibleChapters.ts`. Versions (`data/bibleBooks.ts`): AYT (Indonesian, CC BY-NC-SA, 66 books),
  WEB-C (English, public domain, 73 books, Catholic order), BSB (English, public domain, 66 books).
- The official Catholic Indonesian text (TB + Deuterokanonika, LAI) is copyrighted, so it is not bundled; the reader
  links each chapter to imankatolik.or.id instead (`tbChapterUrl`). Greek Esther / Daniel use the ids EST / DAN, so a
  position survives a version switch (verse numbers can differ in those books).
- Book ids are eBible codes (`JOH`, `1CO`, …). Highlights/comments live in `AppData.bible.notes`, keyed
  `BOOK.chapter.verse` — the same key in every version. A comment sits on the first verse of the selection
  (`commentEndVerse` = last verse). Reading position (`versionId`, `bookId`, `chapter`, `verse`) is saved after
  scrolling stops; `#/bible?ref=LUK.1.26` opens a passage.
- Highlight colors are CSS tokens `--color-hl-*` (light tints under dark text; deep shades under light text in dark
  mode), so highlights stay readable after switching theme.
- Prayers (`data/prayers.ts`) and rosary (`data/rosary.ts`) are Indonesian; search ignores case/accents
  (`lib/prayers.ts`). Rosary paintings are public-domain works (via Wikimedia Commons or the Web Gallery of Art), stored as WebP in `public/rosary/<mystery id>.webp`; credits live in `data/rosary.ts`.
- Not included on purpose: Puji Syukur / Madah Bakti hymn lyrics (copyrighted).
- Verse topics (`data/verseTopics.ts`): ~100 situations in 6 groups, refs only (text loaded at runtime), English/AYT verse
  numbering. Search in `lib/verseTopics.ts` (title, keywords, intro).
- Daily readings: `lib/liturgicalCalendar.ts` computes the day (Easter computus; Advent 1 = Sunday 27 Nov–3 Dec; Indonesia:
  Epiphany on the Sunday 2–8 Jan, Baptism on the next Sunday or Monday after 7/8 Jan, Ascension Thursday, Corpus Christi
  Sunday; Ordinary Time week after Pentecost counted back from week 34; precedence table of the General Norms; solemnities
  moved off Sundays of Advent/Lent/Easter, St Joseph before Holy Week, Annunciation after Divine Mercy Sunday; Sacred Heart
  clash anticipates the saint). Optional and most obligatory memorials are not tracked (weekday readings shown).
  Keys: Sundays and temporal solemnities (`adv1`, `ot-23`, `easter3`, `christmas`, …) → `LECTIONARY_CYCLE[A|B|C]`; seasonal weekdays (`adv-1-2`, `lent-0-3` = Ash Wednesday,
  `easter-2-5`, `chr-jan3`, `epi-1`, `san-MMDD` feasts) → `LECTIONARY_WEEKDAY`; `ord-W-D` → `LECTIONARY_ORDINARY[I|II]`.
  Liturgical year Y = civil year in which it ends: cycle = C/A/B for Y mod 3 = 0/1/2; Year I when Y is odd.
- `data/lectionary.ts` (generated, citations only, US Lectionary numbering) and `data/reflections.ts` load lazily
  (`import()` in `lib/lectionary.ts`) as separate chunks. `lib/scripture.ts` parses refs (`ISA 63:16b-17, 19b; 64:2-7`,
  `MAT 9:35-10:1`, Greek Esther `EST C:12`), converts Hebrew numbering (psalm titles, Joel 3–4, Malachi 3:19–24, Hosea,
  1 Kings 5, …) to the bundled English numbering, and falls back to WEB-C for books/parts AYT lacks (Deuterocanon,
  Greek Daniel 3:24–90). Reflections are keyed like the lectionary; cycle days get a prefix (`A:ot2`).
- Saints (`data/saints.ts`, lazy-loaded via `lib/saints.ts`): memorials, optional memorials and saints' feasts of the
  General Roman Calendar (incl. decrees to 2026; Immaculate Heart = Saturday after the Sacred Heart), each with Indonesian
  story, "Yang bisa diteladani", patronages, keywords and sources. `saintsForDay` gives the status: celebrated (feast day,
  also when transferred), memorial / optional on ordinary weekdays, commemoration on Lent / 17–24 Dec / Christmas-octave
  weekdays, impeded on Sundays, solemnities, feasts and Holy Week. An obligatory memorial sets the displayed color.
  Memorials keep the weekday readings.
