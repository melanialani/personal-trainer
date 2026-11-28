/**
 * Journal content (Indonesian, by request). Prompts follow the personal prayer "Doa Malam: Bicara dengan Tuhan"
 * (`data/prayers.ts`, id `doa-malam-bicara-dengan-tuhan`; the user's own epub) word for word, plus the reflection
 * questions the user asked for. Ids are stored in user data: never rename them.
 */
import type { MoodLevel, PeriodFlow } from '../types';

export interface JournalPrompt {
  id: string;
  label: string;
  placeholder: string;
  /** Section heading the prompt is shown under. */
  section: 'day' | 'heart' | 'faith' | 'ahead';
}

export const JOURNAL_SECTIONS: { id: JournalPrompt['section']; title: string }[] = [
  { id: 'day', title: 'Hari ini' },
  { id: 'heart', title: 'Hatiku' },
  { id: 'faith', title: 'Bersama Tuhan' },
  { id: 'ahead', title: 'Ke depan' },
];

export const JOURNAL_PROMPTS: JournalPrompt[] = [
  { id: 'feeling', section: 'day', label: 'Hari ini aku merasa …', placeholder: 'lelah tapi lega, karena …' },
  { id: 'happened', section: 'day', label: 'Apa yang terjadi hari ini?', placeholder: 'Ceritakan harimu …' },
  { id: 'remember', section: 'day', label: 'Yang paling kuingat dari hari ini adalah …', placeholder: 'satu momen yang paling membekas' },
  { id: 'grateful', section: 'heart', label: 'Terima kasih, Tuhan, untuk …', placeholder: 'hal kecil atau besar yang kusyukuri' },
  { id: 'burden', section: 'heart', label: 'Kalau ada yang mengganjal di hatiku, itu …', placeholder: 'yang membuat hati berat' },
  { id: 'reflection', section: 'heart', label: 'Refleksiku', placeholder: 'Apa yang kupelajari hari ini?' },
  { id: 'sins', section: 'faith', label: 'Dosa-dosaku hari ini', placeholder: 'pemeriksaan batin: pikiran, perkataan, perbuatan, kelalaian' },
  { id: 'improve', section: 'faith', label: 'Yang bisa aku perbaiki', placeholder: 'langkah kecil yang bisa kulakukan' },
  { id: 'surrender', section: 'faith', label: 'Malam ini aku serahkan kepada-Mu …', placeholder: 'yang ingin kulepaskan' },
  { id: 'request', section: 'faith', label: 'Permohonanku hari ini', placeholder: 'harapan atau doaku' },
  { id: 'needTomorrow', section: 'ahead', label: 'Untuk besok, aku butuh …', placeholder: 'kesabaran, waktu, bantuan …' },
  { id: 'toRemember', section: 'ahead', label: 'Yang perlu aku ingat', placeholder: 'pengingat untuk diriku' },
];

/** The night prayer's blanks ("……"), in order, filled from these prompts. */
export const NIGHT_PRAYER_ID = 'doa-malam-bicara-dengan-tuhan';
export const NIGHT_PRAYER_BLANKS = ['feeling', 'remember', 'burden', 'surrender', 'grateful', 'needTomorrow'];

export const MOODS: { value: MoodLevel; emoji: string; label: string }[] = [
  { value: 1, emoji: '😢', label: 'Sangat buruk' },
  { value: 2, emoji: '😕', label: 'Kurang baik' },
  { value: 3, emoji: '😐', label: 'Biasa saja' },
  { value: 4, emoji: '🙂', label: 'Baik' },
  { value: 5, emoji: '😄', label: 'Sangat baik' },
];

export const FEELINGS: { id: string; label: string }[] = [
  { id: 'happy', label: 'Bahagia' },
  { id: 'grateful', label: 'Bersyukur' },
  { id: 'calm', label: 'Tenang' },
  { id: 'excited', label: 'Bersemangat' },
  { id: 'loved', label: 'Dicintai' },
  { id: 'tired', label: 'Lelah' },
  { id: 'anxious', label: 'Cemas' },
  { id: 'sad', label: 'Sedih' },
  { id: 'angry', label: 'Marah' },
  { id: 'stressed', label: 'Stres' },
  { id: 'lonely', label: 'Kesepian' },
  { id: 'guilty', label: 'Merasa bersalah' },
];

/** Common premenstrual / period symptoms (ACOG FAQ057 "Premenstrual Syndrome"). */
export const CYCLE_SYMPTOMS: { id: string; label: string }[] = [
  { id: 'cramps', label: 'Kram perut' },
  { id: 'bloating', label: 'Kembung' },
  { id: 'breast', label: 'Payudara nyeri' },
  { id: 'headache', label: 'Sakit kepala' },
  { id: 'backache', label: 'Nyeri punggung' },
  { id: 'acne', label: 'Jerawat' },
  { id: 'cravings', label: 'Ngidam makanan' },
  { id: 'fatigue', label: 'Lemas' },
  { id: 'irritable', label: 'Mudah marah' },
  { id: 'insomnia', label: 'Sulit tidur' },
];

export const FLOWS: { value: PeriodFlow; label: string }[] = [
  { value: 'light', label: 'Sedikit' },
  { value: 'medium', label: 'Sedang' },
  { value: 'heavy', label: 'Banyak' },
];
