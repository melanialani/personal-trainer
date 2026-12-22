# Test report — v1.8.1

- **Date:** 2026-12-22
- **Commit:** see the v1.8.1 commit on branch `claude/epic-wozniak-4bxjp1`
- **Scope:** Diet guide content (Kapsul SingMax, "SULEM vs SingMax" section) and photos in guide sections
  (`images` on `CareGuideSection`, files in `public/guides/slimming/`). No `AppData` change. See `CHANGELOG.md`.
- **Checks:** `npm run typecheck` ✅ · unit ✅ · e2e ✅ · offline (production build) ✅

## Result

| Suite | Runs | Result |
| --- | --- | --- |
| Unit tests (8 files) | 145 | 145 passed |
| `e2e/food-health.spec.ts` › Diet guide (desktop + phone) | 8 | 8 passed (2 new) |
| Full e2e run | 598 | 597 passed, 1 skipped by design (phone-only navigation test on desktop) |
| `e2e-pwa/offline.spec.ts` (production build, phone) | 3 | 3 passed |

No bugs found; none left open.

### New cases
E2E (Diet guide › slimming capsules guide compares SULEM and SingMax with product photos):
- Search "singmax" → 1 guide; the comparison heading and the BPOM / dose cells are shown.
- 4 photos load (decoded, width > 0); a photo links to its full-size file under the app base path, in a new tab.
- A photo caption is searchable ("deskripsi toko" → 1 guide); a guide without photos shows no image.
- Negative: "singmax zzqqxx" → "No guides match".

Screenshot: `slimming-compare-phone.webp` (Pixel 7).

## Not covered automatically
Real phones and Safari; whether the BPOM numbers are valid (taken from the seller listing, not checked on
cekbpom.pom.go.id); later price changes on the store.
