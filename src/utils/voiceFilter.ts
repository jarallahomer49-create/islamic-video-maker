import type { MaleVoiceOption } from '../types/studio';

// Six Arabic male voices, picked so each one sounds clearly different from the others.
// `description` is the short tone label shown next to the name in the voice picker.
export const MALE_ARABIC_VOICES: MaleVoiceOption[] = [
  {
    id: 'hamed',
    name: 'حامد (السعودية)',
    dialect: 'العربية الفصحى',
    description: 'صوت رخيم هادئ',
    edgeVoice: 'ar-SA-HamedNeural',
    stylePrompt: 'Calm dignified Saudi Arabic male narrator',
    pitchHz: 102,
  },
  {
    id: 'shakir',
    name: 'شاكر (مصر)',
    dialect: 'فصحى كلاسيكية',
    description: 'نبرة كلاسيكية وثائقية عميقة',
    edgeVoice: 'ar-EG-ShakirNeural',
    stylePrompt: 'Deep classical Egyptian Arabic male narrator',
    pitchHz: 98,
  },
  {
    id: 'hamdan',
    name: 'حمدان (الإمارات)',
    dialect: 'خليجي فصيح',
    description: 'نبرة دافئة متزنة',
    edgeVoice: 'ar-AE-HamdanNeural',
    stylePrompt: 'Deep serene Emirati Arabic male narrator',
    pitchHz: 96,
  },
  {
    id: 'taim',
    name: 'تيم (الأردن)',
    dialect: 'فصحى إذاعية',
    description: 'أداء إذاعي خفيف وواضح',
    edgeVoice: 'ar-JO-TaimNeural',
    stylePrompt: 'Crisp radio broadcast Jordanian Arabic male narrator',
    pitchHz: 106,
  },
  {
    id: 'fahed',
    name: 'فهد (الكويت)',
    dialect: 'فصحى جليلة',
    description: 'إلقاء خطابي جهوري',
    edgeVoice: 'ar-KW-FahedNeural',
    stylePrompt: 'Resonant authoritative Kuwaiti Arabic male narrator',
    pitchHz: 93,
  },
  {
    id: 'jamal',
    name: 'جمال (المغرب)',
    dialect: 'فصحى مغربية',
    description: 'أسلوب رسمي رصين',
    edgeVoice: 'ar-MA-JamalNeural',
    stylePrompt: 'Formal composed Moroccan Arabic male narrator',
    pitchHz: 97,
  },
];

const FEMALE_VOICE_BLOCKLIST = [
  'salma',
  'zariyah',
  'laila',
  'rana',
  'hoda',
  'amina',
  'noura',
  'amal',
  'fatima',
  'iman',
  'sana',
  'rawda',
  'khadija',
  'maryam',
  'female',
  'woman',
  'girl',
  'sara',
  'latifa',
  'yasmin',
  'سلمى',
  'ليلى',
  'فاطمة',
  'أمينة',
  'نورة',
  'هدى',
  'سارة',
];

const MALE_VOICE_ALLOWLIST_HINTS = [
  'hamed',
  'hamdan',
  'shakir',
  'moaz',
  'fahed',
  'fahad',
  'tariq',
  'tarik',
  'maged',
  'naayf',
  'bassel',
  'jamal',
  'omar',
  'salman',
  'abdullah',
  'taim',
  'laith',
  'saleh',
  'ali',
  'male',
  'حامد',
  'فهد',
  'طارق',
  'ماجد',
  'عمر',
];

export interface BasicVoiceInfo {
  name: string;
  lang: string;
}

export function isStrictlyMaleArabicVoice(voice: BasicVoiceInfo): boolean {
  const lang = (voice.lang || '').toLowerCase();
  if (!lang.startsWith('ar')) return false;

  const lowerName = (voice.name || '').toLowerCase();
  if (FEMALE_VOICE_BLOCKLIST.some((blocked) => lowerName.includes(blocked))) {
    return false;
  }
  if (MALE_VOICE_ALLOWLIST_HINTS.some((allowed) => lowerName.includes(allowed))) {
    return true;
  }
  return !lowerName.includes('google العربية');
}

export function filterMaleArabicWebVoices<T extends BasicVoiceInfo>(voices: T[]): T[] {
  return voices.filter((v) => isStrictlyMaleArabicVoice(v));
}
