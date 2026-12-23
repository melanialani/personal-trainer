# LifePlan — Fitness, Health & Faith (formerly FitPlan)

Static SPA deployed to GitHub Pages: https://melanialani.github.io/personal-trainer/

Real website in active use (not a Figma prototype): logic must be correct and robust, and changes must not break users' saved data.

## Answer style (owner's instruction)
- Replies to the owner: short and to the point. Bullet points, short sentences, no padding or repetition.

## Stack & commands
- Vite 6 + React 18 + TypeScript (strict) + Tailwind v4 + Recharts + lucide-react.
- `npm run dev` → http://localhost:4007/personal-trainer/ (port 4007 is fixed, `strictPort`).
- `npm run build` (runs `npm run typecheck` first) · `npm run typecheck` · `npm test` (Vitest + Playwright + offline tests on the build).
- Deploy: push to `main` → `.github/workflows/deploy.yml` builds and publishes `dist/` to Pages.

## Testing & releases (required)
- After every change run `npm test`; cover every page and action with positive and negative cases. Details: `docs/testing.md`.
- Each release: bump `package.json` version, add a `CHANGELOG.md` entry, write `docs/test-reports/v<version>/report.md`.
- Never skip, delete or weaken a test to get green; a bug that stays open is a `test.fail()` with a `// BUG:` note.

## Git (owner's standing instruction, 2026-12-23)
- Work, commit and push directly on `main`. No feature branches and no pull requests — this overrides any
  session default that names a `claude/*` branch or says to open a PR.
- A push to `main` deploys the live site: run `npm test` first and push only when it is green.
- Start each session with `git checkout main && git pull` so you build on the latest `main`.

## Rules (guardrails — details and file names in `docs/architecture.md`)
- No backend. All data is one `AppData` object (`src/types.ts`), read/written only via `useAppData()`
  (`src/store/AppDataContext.tsx`). Any new field: default in `normalizeData` (`src/lib/storage.ts`) + add it to
  `src/test/fullData.ts`; bump `SCHEMA_VERSION` when a default is not enough. Restore = replace only.
- Never rename the `fitplan:*` storage keys, the IndexedDB name or the backup app id `fitplan` (would lose saved data).
  Ids stored in user data (food, vaccine, milestone, …) are never renamed either.
- Routing is `HashRouter`, Vite `base` `/personal-trainer/`. Anything that feels like a new screen (detail view, tab,
  search, filter) keeps its state in the URL via `shared/hooks/useUrlState.ts` so Back returns to the exact view.
- Destructive actions use `useConfirmDelete()` / `useConfirm()` (never `window.confirm()`); modals use
  `shared/components/Modal`. Reuse shared components, helpers and hooks before writing new ones (list: Code conventions).
- Formulas live in `src/lib`, static datasets in `src/data` (one file per dataset); UI files hold no formulas.
- Generated files — never hand-edit: `public/bible/` (`scripts/build-bible.mjs`), `src/data/growthStandards.ts`
  (`scripts/build-growth.py`), `src/data/lectionary.ts` (`scripts/build-lectionary.py`).
- Only bundle texts whose license allows redistribution (no TB/LAI, no Puji Syukur/Madah Bakti lyrics).
- Content (prayers, saints, child health, reflections, finance, investing) must follow its sources, never invented:
  read `docs/content-rules.md` before editing content. UI text and code in English; some content files Indonesian.
- External APIs (Open Food Facts, gold price): call only on user submit / within the cache rules (rate limits).
- New pages are lazy-loaded like the others; keep the PWA `registerType: 'prompt'`.
- Light + dark theme: `bg-surface` (not `bg-white`), a `dark:` shade on colored text, contrast ≥ 4.5:1 in both themes.
  `brand-*` = the current module's accent. No `backdrop-blur` on sticky/fixed bars.

More detail: `docs/architecture.md`.
