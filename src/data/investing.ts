import type { HistoryYear, Instrument, RiskProfile, Scenario } from './investing.types';

export type { HistoryYear, Instrument, InvestApp, RiskProfile, Scenario, ScenarioId } from './investing.types';
export { INVEST_APPS } from './investApps';

/*
 * Investment planner data (Finance → Invest). General education, not advice. Checked 16 Dec 2026 through news coverage of
 * official releases (pages could not be opened directly; figures marked ≈ are derived):
 * - CPI (December yoy): BPS press releases 2016–2025; 2026 = November yoy 3,01% (BPS via Bisnis 1 Dec 2026).
 * - BI Rate at year end: Bank Indonesia (via Bisnis/Kontan); 2026 raised to 6,25% on 16 Dec 2026.
 * - USD/IDR: JISDOR 30 Dec 2016, 29 Dec 2017, 30 Dec 2022, 29 Dec 2023 (Kontan; another source 15.416), 30 Dec 2024, 30 Dec 2025,
 *   11 Dec 2026; 2018 Finance Minister; 2019–2021 OECD end-of-period spot (FRED CCUSSP02IDA650N).
 * - IHSG close: IDX via Bisnis/Kontan; 2026 = 5.170 on 14 Dec 2026 (record 9.134 on 20 Jan 2026, low 4.994 on 19 Oct).
 * - Antam 1 g selling price at year end: Bisnis, Kontan, Okezone, detik; 2016 (≈588.000) and 2020 (≈965.000) derived from
 *   prices a few days later; 2026 = 14 Dec 2026 (buyback Rp2.223.000).
 * - Outlook: IMF WEO Oct 2026 (growth 5,1% 2027; CPI 2,8%), IMF Article IV Jan 2026 (medium term ≈5,2%), World Bank 5,2%,
 *   OECD 5,0%, RPJMN 2025–2029 (Perpres 12/2025, 8% by 2029), BI target 2,5% ± 1% to 2027 (PMK 31/2024), SBN 10y yield
 *   8,03% (12 Dec 2026), Damodaran Indonesia equity risk premium 6,69% (Jan 2026), World Gold Council long-run model
 *   ≈5%/yr in USD, analyst IHSG targets end-2027 5.500–7.000.
 * - Scenario returns below are this app's own estimates built from those anchors (explained in data/investGuides.ts,
 *   "outlook-2036"), not published forecasts.
 */

export const SCENARIOS: Scenario[] = [
  {
    id: 'pessimistic',
    label: 'Pessimistic',
    description: 'A lost decade: rupiah keeps weakening, Indonesia is cut from MSCI emerging markets, rates stay high, gold stalls after its boom.',
  },
  {
    id: 'base',
    label: 'Base',
    description: 'Growth ≈ 5%, inflation ≈ 3%, rupiah −3% a year: roughly what the last 10 years looked like on average.',
  },
  {
    id: 'optimistic',
    label: 'Optimistic',
    description: 'Reforms work, money flows back into Indonesian stocks and bonds after the 2026 crash, rates fall from today’s high level.',
  },
];

export const INSTRUMENTS: Instrument[] = [
  {
    id: 'moneyMarket',
    name: 'Money market fund / deposit',
    short: 'Money market',
    risk: 1,
    returns: { pessimistic: 2.5, base: 3.75, optimistic: 4.75 },
    badYearDropPercent: 0,
    apps: ['bibit', 'bareksa', 'ajaib', 'makmur', 'bank-apps'],
    entry: {
      mode: 'now',
      months: 1,
      how: 'Beli sekaligus di reksa dana pasar uang (RDPU). Ini juga "tempat parkir" untuk porsi yang masih menunggu dibeli.',
      why: 'Harga RDPU hampir tidak pernah turun, jadi tidak ada untungnya mencicil. Bisa dicairkan 1–2 hari kerja.',
    },
  },
  {
    id: 'bonds',
    name: 'Retail gov. bonds / bond fund',
    short: 'Bonds',
    risk: 2,
    returns: { pessimistic: 4.5, base: 5.9, optimistic: 7 },
    badYearDropPercent: 5,
    apps: ['bibit', 'bareksa', 'ipot', 'bank-apps'],
    entry: {
      mode: 'wait',
      months: 1,
      how: 'Tunggu masa penawaran SBN ritel (ORI/SR/ST, ada beberapa kali setahun; ORI biasanya dibuka awal tahun). Sambil menunggu, parkir di RDPU. Alternatif tanpa menunggu: reksa dana pendapatan tetap.',
      why: 'SBN ritel dijamin negara dan kuponnya dikunci saat beli (2026: 5,45–7,05%/tahun), jadi waktu beli tidak perlu ditebak — cukup ikut masa penawaran berikutnya.',
    },
  },
  {
    id: 'gold',
    name: 'Gold',
    short: 'Gold',
    risk: 3,
    returns: { pessimistic: 1, base: 6.5, optimistic: 11 },
    badYearDropPercent: 25,
    apps: ['tring', 'bareksa', 'pluang', 'ipot'],
    entry: {
      mode: 'monthly',
      months: 10,
      how: 'Cicil tiap bulan (emas digital mulai Rp10 ribu). Kalau mau emas fisik, cetak setelah terkumpul ≥ 5 gram.',
      why: 'Harga emas naik-turun tajam (Antam turun ± 20% dari rekor Jan 2026 ke Des 2026) dan selisih harga beli dengan harga jual kembali (buyback) besar — emas Antam Des 2026: Rp2.495.000 vs Rp2.223.000 per gram (±11%). Mencicil meratakan harga beli, sehingga tidak "nyangkut" di puncak.',
    },
  },
  {
    id: 'indexFund',
    name: 'Stock index fund / ETF',
    short: 'Index fund',
    risk: 4,
    returns: { pessimistic: 2, base: 9, optimistic: 14 },
    badYearDropPercent: 40,
    apps: ['bibit', 'bareksa', 'ajaib', 'ipot', 'stockbit'],
    entry: {
      mode: 'monthly',
      months: 6,
      how: 'Cicil tiap bulan di reksa dana indeks / ETF (mis. indeks LQ45 atau IDX30), pakai fitur beli rutin (auto-debit) bila ada.',
      why: 'Saham bisa turun 40% dalam setahun (IHSG 2026 ±−40%). Masuk bertahap mengurangi risiko membeli tepat sebelum jatuh; reksa dana indeks sudah tersebar di puluhan saham.',
    },
  },
  {
    id: 'stocks',
    name: 'Individual stocks',
    short: 'Stocks',
    risk: 5,
    returns: { pessimistic: 0, base: 8.5, optimistic: 15 },
    badYearDropPercent: 50,
    apps: ['stockbit', 'ajaib', 'ipot', 'bank-brokers'],
    entry: {
      mode: 'monthly',
      months: 12,
      how: 'Mulai paling akhir, setelah porsi lain jalan. Beli bertahap, 3–5 saham besar yang dipahami bisnisnya, lewat sekuritas (RDN atas nama sendiri).',
      why: 'Saham satuan paling berisiko (bisa −50%) dan butuh waktu belajar. Porsi kecil + bertahap = belajar dengan uang yang siap hilang sebagian.',
    },
  },
];

export const RISK_PROFILES: RiskProfile[] = [
  {
    id: 'conservative',
    label: 'Conservative',
    who: 'You would lose sleep over a 10% drop, or may need the money within 3 years.',
    horizon: '≥ 2 years',
    allocation: { moneyMarket: 30, bonds: 50, gold: 10, indexFund: 10, stocks: 0 },
  },
  {
    id: 'moderate',
    label: 'Moderate',
    who: 'You can ride out a 15–20% drop and leave the money for 5 years or more.',
    horizon: '≥ 5 years',
    allocation: { moneyMarket: 15, bonds: 35, gold: 15, indexFund: 30, stocks: 5 },
  },
  {
    id: 'aggressive',
    label: 'Aggressive',
    who: 'You can watch it fall 30% without selling and will not touch it for 10 years.',
    horizon: '≥ 10 years',
    allocation: { moneyMarket: 5, bonds: 20, gold: 15, indexFund: 45, stocks: 15 },
  },
];

/** End of 2016: the starting point of the 10-year look-back. */
export const HISTORY_START: HistoryYear = {
  year: 2016,
  inflation: 3.02,
  biRate: 4.75,
  usdIdr: 13_436,
  ihsg: 5_296.71,
  goldPerGram: 588_000,
  note: 'IHSG +15%. BI beralih ke suku bunga acuan 7-day reverse repo (4,75%). Harga emas Antam ± Rp588 ribu/gram.',
};

export const HISTORY: HistoryYear[] = [
  { year: 2017, inflation: 3.61, biRate: 4.25, usdIdr: 13_548, ihsg: 6_355.65, goldPerGram: 632_000, note: 'IHSG +20%, rekor baru. Bunga turun.' },
  {
    year: 2018,
    inflation: 3.13,
    biRate: 6,
    usdIdr: 14_481,
    ihsg: 6_194.5,
    goldPerGram: 667_000,
    note: 'The Fed menaikkan bunga; rupiah tembus Rp15.000 (Okt). BI naik 6× (+1,75%). IHSG −2,5%. Kupon ORI015 8,25% — tertinggi dekade ini.',
  },
  { year: 2019, inflation: 2.72, biRate: 5, usdIdr: 13_901, ihsg: 6_299.54, goldPerGram: 762_000, note: 'Perang dagang AS–Tiongkok. BI memangkas bunga. Emas mulai naik.' },
  {
    year: 2020,
    inflation: 1.68,
    biRate: 3.75,
    usdIdr: 14_105,
    ihsg: 5_979.07,
    goldPerGram: 965_000,
    note: 'COVID-19: IHSG jatuh ke 3.938 (24 Mar, −37%) lalu pulih; ekonomi −2,1%. Emas rekor Rp1,065 juta (Agu).',
  },
  { year: 2021, inflation: 1.87, biRate: 3.5, usdIdr: 14_269, ihsg: 6_581.48, goldPerGram: 938_000, note: 'Pemulihan. Bunga terendah (BI 3,5%); deposito nyaris kalah inflasi. Emas sedikit turun.' },
  { year: 2022, inflation: 5.51, biRate: 5.5, usdIdr: 15_592, ihsg: 6_850.61, goldPerGram: 1_020_000, note: 'Harga BBM naik → inflasi 5,5%. BI menaikkan bunga dari 3,5% ke 5,5%.' },
  { year: 2023, inflation: 2.61, biRate: 6, usdIdr: 15_439, ihsg: 7_272.79, goldPerGram: 1_130_000, note: 'Inflasi kembali rendah. BI 6%. IHSG +6%.' },
  { year: 2024, inflation: 1.57, biRate: 6, usdIdr: 16_162, ihsg: 7_079.9, goldPerGram: 1_515_000, note: 'IHSG −2,7% (terburuk di ASEAN), rupiah −4,6%. Emas +34%.' },
  {
    year: 2025,
    inflation: 2.92,
    biRate: 4.75,
    usdIdr: 16_782,
    ihsg: 8_646.94,
    goldPerGram: 2_501_000,
    note: 'Trading halt 18 Mar & 8 Apr (tarif AS). Menkeu berganti (Sep). BI memangkas 5× ke 4,75%. Akhir tahun IHSG +22% (rekor), emas Antam +65%.',
  },
  {
    year: 2026,
    inflation: 3.01,
    biRate: 6.25,
    usdIdr: 18_423,
    ihsg: 5_170,
    goldPerGram: 2_495_000,
    note: 'Tahun berat: MSCI membekukan lalu mempertimbangkan menurunkan status Indonesia; IHSG dari rekor 9.134 (Jan) ke ± 5.170 (−40%). Perang Iran, minyak > US$100, rupiah rekor terlemah ± Rp18.400, BI naik 5× ke 6,25%. Emas rekor Jan lalu turun; dalam rupiah datar. (Angka per 11–14 Des 2026; inflasi = Nov.)',
  },
];
