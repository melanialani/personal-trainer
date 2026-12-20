/*
 * PLN household electricity tariffs (Home → Electricity).
 *
 * Rates for October–December 2026 (Q4 2026): the government kept every tariff unchanged, as reported by
 * metrotvnews.com ("Daftar Lengkap Tarif Listrik PLN Akhir Oktober 2026 per kWh"), detik.com
 * ("Daftar lengkap tarif listrik Oktober 2026") and Kompas.com (2 November 2026, "Tarif listrik PLN November 2026").
 * These are news reports of the ESDM decision, checked 20 December 2026. Rates change each quarter: the page tells
 * the user to check PLN Mobile, and lets them type their own rate. Street-lighting tax (PPJ, 3–10% by region) and
 * stamp duty are not included.
 */

import type { TariffId } from '../types';

export interface Tariff {
  id: TariffId;
  label: string;
  /** Rupiah per kWh; 0 for 'custom' (the user's own rate is used). */
  pricePerKwh: number;
}

export const TARIFFS_AS_OF = 'Oct–Dec 2026';

export const TARIFFS: Tariff[] = [
  { id: 'r1-450', label: '450 VA (subsidized)', pricePerKwh: 415 },
  { id: 'r1-900-sub', label: '900 VA (subsidized)', pricePerKwh: 605 },
  { id: 'r1-900', label: '900 VA (non-subsidized)', pricePerKwh: 1352 },
  { id: 'r1-1300', label: '1.300 – 2.200 VA', pricePerKwh: 1444.7 },
  { id: 'r2-3500', label: '3.500 VA and above', pricePerKwh: 1699.53 },
  { id: 'custom', label: 'My own rate', pricePerKwh: 0 },
];

export const DEFAULT_TARIFF_ID: TariffId = 'r1-1300';

/** Mains voltage used to turn watts into amps (Indonesia: 220 V nominal). */
export const MAINS_VOLTAGE = 220;

/** A plug or extension should not carry more than this share of its rating for long (common electrician rule). */
export const SAFE_LOAD_SHARE = 0.8;

/** Plug ratings offered in the form; 0 = straight into the wall socket (no smart plug or extension). */
export const PLUG_RATINGS = [0, 10, 13, 16] as const;

/**
 * The example appliance: an Electrolux instant water heater EWE241MX-DST2, rated 2,400 W (Electrolux Indonesia
 * product page "2.4kW ComfortFlow 800 electric instant water heater", electrolux.co.id, and its 2024 water heater
 * brochure), on a 16 A smart plug that measured 57,15 kWh from 1 January to 18 December 2026 (352 days).
 */
export const EXAMPLE_APPLIANCE = {
  name: 'Instant water heater (Electrolux EWE241MX)',
  watts: 2400,
  usageMode: 'measured' as const,
  minutesPerDay: 0,
  measuredKwh: 57.15,
  measuredDays: 352,
  minutesPerUse: 10,
  plugAmps: 16,
  note: 'Smart plug reading, 1 Jan – 18 Dec 2026',
};

/** Short tips shown under the list. */
export const ELECTRICITY_TIPS: { title: string; text: string }[] = [
  {
    title: 'Where to find the watts',
    text: 'On the sticker or plate on the appliance ("2400W", "2.4 kW"), or in its manual. Instant water heaters usually draw 2.400–5.000 W.',
  },
  {
    title: 'Measured beats guessed',
    text: 'A smart plug with energy statistics gives the real kWh. Enter the kWh and the number of days it covers; minutes a day are only an estimate.',
  },
  {
    title: 'Plug safety: the 80% rule',
    text: 'Amps = watts ÷ 220 V. Keep a plug or extension at or below 80% of its rating for long use. A no-brand plug may not reach the rating printed on the box: if it feels hot after use, unplug it.',
  },
  {
    title: 'What the bill adds',
    text: 'PLN rates change each quarter: check PLN Mobile. The street-lighting tax (PPJ, about 3–10% by region) is not included here.',
  },
];
