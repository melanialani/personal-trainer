# Test report — v1.3.0

- **Date:** 2026-11-28
- **Scope:** new Journal module (Today, Calendar & History), calendar shared with Cycle, period days → Cycle log,
  weight → Weight log, voice typing, "Pray it", question settings, journal in backups. See `CHANGELOG.md`.
- **Checks:** `npm run build` ✅ · `npm run test:unit` ✅ · `npm run test:e2e` ✅

## Result

| Suite | Runs | Result |
| --- | --- | --- |
| Unit tests (4 files) | 67 | 67 passed |
| ↳ `src/lib/journal.test.ts` (new) | 18 | 18 passed |
| `e2e/journal.spec.ts` (new, desktop + phone) | 32 | 32 passed |
| `e2e/smoke.spec.ts` (24 routes incl. `/journal`, `/journal/history`) | 96 | 96 passed |
| `e2e/navigation.spec.ts` | 31 (+1 phone-only skip) | 31 passed |
| `e2e/backup.spec.ts` | 36 | 36 passed |
| `e2e/fitness.spec.ts`, `food-health.spec.ts`, `parenting-spiritual.spec.ts` | 318 | 318 passed |
| **Total e2e** | **513** | **513 passed** (1 skipped by design) |

Backup round trip (`storage.test.ts`) now includes journal pages, commitments and question settings in the full data set.

### Journal cases
Positive:
- Mood, feelings and answers save themselves ("Saved") and are back after reload.
- Each day has its own page; the day is in the URL; previous/next day.
- Period **Yes** today → open-ended period in the Cycle log; flow + symptoms stored on the page; the Cycle page and the
  Journal calendar both show that day as a logged period **with the mood**; **No** removes it.
- Past days: Yes on three days in a row → one period; switching off the last day trims it.
- Weight: an existing weigh-in is shown; a new value updates the same Weight-log entry (one per day) and shows on the Weight page.
- Commitments: add with a date (button and Enter), tick off on the page, open ones from other days show on today's page
  and on History (overdue marked), tick off there, delete.
- Pray it: the night prayer with the day's answers and request; Back closes it.
- Questions: hide two; a hidden question that has text still shows on that day; gone on other days.
- Voice typing (fake speech engine): spoken words are appended; language `id-ID`.
- History: list, accent-insensitive search, open a page from the list and from the calendar; Back returns.
- The backup file contains the journal and the question settings.

Negative:
- An untouched page is not stored; clearing the only text removes the page.
- An impossible date in the URL falls back to today.
- A middle day of a logged period cannot be switched off from the journal (hint points to the Cycle page).
- Future days: period and weight are disabled; nothing stored.
- Weight 10 kg → error, nothing written.
- Add commitment is disabled while empty; hiding every question is blocked ("Keep at least one question").
- Microphone blocked → clear message; a browser without speech support shows no mic button.
- Male profile → no period section.

Unit (`journal.test.ts`): every Yes/No path of `setPeriodDay` (new today / past day, extend, move start, join two periods,
already inside, remove one-day, trim first/last, middle day untouched, end an ongoing period, Yes→No leaves no trace),
empty-page rules, open-commitment ordering and toggling, search, and the prayer fill (6 blanks in order, unanswered stay
open, request before "Amin.").

## Bugs found during this version
None in the app. Test-side fixes: locators made exact (the mic buttons share words with the questions); ticking an
open commitment removes it from the list, so the test clicks and expects it to disappear.

UX change after a visual check: on phones the period/weight card moved right under the mood, so the quick inputs come
before the long writing questions.

## Screenshots (phone)
| Today (light) | Today (dark) | Calendar & History (dark) |
| --- | --- | --- |
| ![light](journal-light.webp) | ![dark](journal-dark.webp) | ![history](journal-history-dark.webp) |

## Not covered automatically
- Real voice typing (microphone + Google/Apple speech service; needs internet). Firefox has no speech support.
- Safari/WebKit layout.
