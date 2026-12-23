# Content rules: language and sources

UI text and code are in English. The files below hold Indonesian content (by request), and some carry
source rules. Add a row here when a new content file is not in English or needs sources.

## Never invented
- **Prayers** (`src/data/prayers.ts`, `rosary.ts`): verified Catholic (KWI) wording only. The only exception
  is the `personal` category (Doa Pribadi): personal prayers written on request, labeled as not official, no sources.
- **Saints** (`src/data/saints.ts`): stories come from the sources cited in each entry; legends are marked as tradition.
- **Child health** (`vaccines.ts`, `childSupplements.ts`, `milestones.ts`, growth): official sources only
  (IDAI, Kemenkes, WHO, CDC), cited in the data file.
- **Reflections** (`src/data/reflections.ts`): written for the app, labeled as not official Church texts, and must
  follow the day's actual readings.
- **Finance guides** (`financeGuides.ts`): general education, no product picks; sources and rough, dated figures in
  the file header.
- **Investing** (`investing.ts`): dated sources; scenario returns are the app's own estimates and stay labeled as such.
- **Journal prompts** (`journal.ts`): follow the user's night prayer word for word.

## Indonesian content by file

| File | Indonesian content |
| --- | --- |
| `src/data/foods.ts`, `mealTemplates.ts` | Food names, serving labels, meal template titles |
| `src/data/medicines.ts`, `careGuides.ts`, `symptomGuides.ts` | All content |
| `src/data/prayers.ts`, `rosary.ts` | All content |
| `src/data/vaccines.ts`, `childSupplements.ts`, `milestones.ts`, `parentingStages.ts` | All content |
| `src/data/dietGuides.ts` | All content |
| `src/data/financeGuides.ts`, `financeReasons.ts` | Guides; "why we suggest this" reasons |
| `src/data/investGuides.ts`, `investApps.ts`, `investing.ts` | Guides, app profiles, history notes |
| `src/data/cycle.ts` | Cycle messages |
| `src/data/journal.ts` | Prompts, moods, feelings, symptoms |
| `src/data/verseTopics.ts` | Verse topics |
| `src/data/reflections.ts`, `saints.ts` | All content |
| `src/lib/liturgicalCalendar.ts` | Liturgical day names |
| `src/lib/lectionary.ts` | Reading labels |
