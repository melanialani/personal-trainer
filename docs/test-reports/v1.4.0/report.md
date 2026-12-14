# Test report — v1.4.0

- **Date:** 2026-12-14
- **Commit:** not committed yet (working tree on `main`, base `3d95c53`)
- **Scope:** new Finance module (Savings Simulator, Emergency Fund, Gold, Finance Guide), `MoneyInput`, required
  asterisk on `Field`, finance data in backups and sample data. See `CHANGELOG.md`.
- **Checks:** `npm run build` ✅ · `npm run typecheck` ✅ · `npm run test:unit` ✅ · `npm run test:e2e` ✅ (after rerunning load timeouts, see below)

## Result

| Suite | Runs | Result |
| --- | --- | --- |
| Unit tests (5 files) | 92 | 92 passed |
| ↳ `src/lib/finance.test.ts` (new) | 25 | 25 passed |
| `e2e/finance.spec.ts` (new, desktop + phone) | 20 | 20 passed |
| `e2e/smoke.spec.ts` (28 routes incl. the 4 Finance routes) | all | passed |
| `e2e/navigation.spec.ts` (module picker now lists Finance) | all | passed |
| **Full e2e run (after the Bible fix)** | 550 | 536 passed, 13 failed, 1 skipped by design |
| ↳ rerun of the 13 failures | 13 | 13 passed (one needed a second try) |
| ↳ `fitness.spec.ts` + `backup.spec.ts` again in full | 188 | 188 passed |
| Bible deep link, `--repeat-each=10` (desktop + phone) | 20 | 20 passed (before the fix: 4 of 12) |

All 13 failures in the full run were the page not appearing within 5 s, in a row on one worker (the dev server
stalling under a 15-minute run); none failed on rerun. The full run before the fix had the same kind of timeouts.

Backup round trip (`storage.test.ts`): the full data set now includes the simulator and emergency inputs, two gold
purchases, the buyback price and its date.

### Finance cases
Positive:
- Simulator: typing the income shows dots straight away (`15000000` → `15.000.000`); tiles update live; with 0% return,
  raise and inflation the balance is exactly 24 × the monthly saving after 2 years; numbers are back after reload.
- Scenario table: 10–50% plus the current rate, sorted, results rising with the rate; **Use 30%** switches the rate;
  return presets fill the return.
- Emergency-fund link: target and "about N months" from the monthly saving; the link opens the Emergency Fund page.
- Emergency Fund: empty state until expenses are entered; 3 → 6 → 12 months as dependents / irregular income are
  ticked; a custom 9 months overrides; still needed, months to full, and the three "where to keep it" amounts add up
  to the target; checkboxes and amounts survive a reload; a full fund shows "Full".
- Gold: add (physical, provider, total shown in the modal), edit keeps the id, delete after confirming; summary with
  total grams, average price, value at the buyback price, gain/loss; the print hint shows from 5 g of digital gold;
  a "below what you paid" note shows at a loss.
- Guide: 8 guides; topic chip (in the URL), search ("LPS"), empty state, clear.
- The module is on the picker and opens on the simulator.

Negative:
- Simulator: empty income, letters, 150%, 0 years and 45% return each show their error; nothing invalid is saved
  and the results keep the last valid numbers.
- Emergency Fund: empty "saved so far" / expenses show errors; stored values unchanged.
- Gold: Save stays disabled while empty, for 0 g, Rp 500/g and a future date; Cancel adds nothing; the price modal
  refuses empty and too-low prices; Cancel on the delete confirm keeps the purchase.

Unit (`finance.test.ts`): compound growth (start balance, raises, inflation, negative return), scenario list,
50/30/20, months to reach (0 / null), recommended months, emergency plan split, gold summary with and without a price,
both validators, Indonesian money formatting and parsing, `normalizeData` defaults and dropping bad gold records, and
the guide data (topics ↔ guides, table row widths).

## Bugs found during this version
- **Older bug, fixed:** `#/bible?ref=LUK.1.26` on a fresh load sometimes opened Matius 1 instead of Lukas 1
  (`e2e/parenting-spiritual.spec.ts:881`, 8 of 12 repeats failed, also on `main` before the Finance change).
  Cause: React StrictMode (dev) mounts `AppDataProvider` twice, so the data was read twice; the second read could
  land after the page applied the link and overwrite it. The discarded first-load read is now ignored
  (`store/AppDataContext.tsx`). The published build has no StrictMode and was not affected.
- Found and fixed during the visual check: long rupiah amounts overflowed the stat tiles and wrapped in table cells.
  Tiles now use a smaller money size with two columns at most, and the money tables do not wrap.

## Not covered
Real phones and Safari. Return presets and the guide figures are rough assumptions; they are not checked against
live rates.

Screenshots (phone, sample data): `finance-simulator.png`, `finance-emergency.png` (dark), `finance-gold.png`.
