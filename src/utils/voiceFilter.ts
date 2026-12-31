import type { MaleVoiceOption } from '../types/studio';

export const MALE_ARABIC_VOICES: MaleVoiceOption[] = [
  {
    id: 'hamed',
    name: 'حامد (السعودية · وقور ورخيم)',
    dialect: 'العربية الفصحى',
    description: 'صوت رجالي سعودي هادئ ووقور ومجاني بالكامل للأحاديث والسلاسل الطويلة',
    edgeVoice: 'ar-SA-HamedNeural',
    stylePrompt: 'Calm dignified Saudi Arabic male narrator',
    pitchHz: 102,
  },
  {
    id: 'hamdan',
    name: 'حمدان (الإمارات · عميق وهادئ)',
    dialect: 'خليجي فصيح',
    description: 'نبرة دافئة وعميقة مريحة للأذن تشبه رواة الوثائقيات الإسلامية',
    edgeVoice: 'ar-AE-HamdanNeural',
    stylePrompt: 'Deep serene Emirati Arabic male narrator',
    pitchHz: 96,
  },
  {
    id: 'moaz',
    name: 'معاذ (قطر · فصيح وواضح)',
    dialect: 'فصحى نقية',
    description: 'مخارج حروف دقيقة وإلقاء سلس وممتاز لرواية الأحاديث النبوية',
    edgeVoice: 'ar-QA-MoazNeural',
    stylePrompt: 'Clear eloquent Qatari Arabic male narrator',
    pitchHz: 104,
  },
  {
    id: 'fahed',
    name: 'فهد (الكويت · جهوري رصين)',
    dialect: 'فصحى جليلة',
    description: 'صوت رجالي جهوري ومهيب يناسب المقاطع الدعوية الطويلة',
    edgeVoice: 'ar-KW-FahedNeural',
    stylePrompt: 'Resonant authoritative Kuwaiti Arabic male narrator',
    pitchHz: 93,
  },
  {
    id: 'abdullah',
    name: 'عبدالله (عُمان · خاشع ومتزن)',
    dialect: 'فصحى وقورة',
    description: 'نبرة روحانية مطمئنة للسرد الهادئ والأحاديث التربوية',
    edgeVoice: 'ar-OM-AbdullahNeural',
    stylePrompt: 'Calm reverent Omani Arabic male narrator',
    pitchHz: 100,
  },
  {
    id: 'ali',
    name: 'علي (البحرين · دافئ ومطمئن)',
    dialect: 'فصحى هادئة',
    description: 'صوت دافئ بنبرة متوازنة وواضحة للآداب والأذكار النبوية',
    edgeVoice: 'ar-BH-AliNeural',
    stylePrompt: 'Warm balanced Bahraini Arabic male narrator',
    pitchHz: 105,
  },
  {
    id: 'taim',
    name: 'تيم (الأردن · إذاعي نقي)',
    dialect: 'فصحى إذاعية',
    description: 'إلقاء إذاعي متقن وهادئ يناسب جميع سلاسل الأحاديث النبوية',
    edgeVoice: 'ar-JO-TaimNeural',
    stylePrompt: 'Crisp radio broadcast Jordanian Arabic male narrator',
    pitchHz: 106,
  },
  {
    id: 'shakir',
    name: 'شاكر (مصر · كلاسيكي عميق)',
    dialect: 'فصحى كلاسيكية',
    description: 'صوت كلاسيكي عميق وواضح يلائم المقاطع التوثيقية والقصص النبوية',
    edgeVoice: 'ar-EG-ShakirNeural',
    stylePrompt: 'Deep classical Egyptian Arabic male narrator',
    pitchHz: 98,
  },
  {
    id: 'laith',
    name: 'ليث (سوريا · نديّ متأنّق)',
    dialect: 'فصحى شامية',
    description: 'نبرة شامية ندية أنيقة بإيقاع متمهل مناسب للسرد الهادئ',
    edgeVoice: 'ar-SY-LaithNeural',
    stylePrompt: 'Elegant soft-spoken Syrian Arabic male narrator',
    pitchHz: 107,
  },
  {
    id: 'saleh',
    name: 'صالح (اليمن · رخيم مؤثّر)',
    dialect: 'فصحى يمنية',
    description: 'صوت رخيم مؤثّر بنبرة عميقة تلائم المواعظ والرقائق',
    edgeVoice: 'ar-YE-SalehNeural',
    stylePrompt: 'Resonant deep Yemeni Arabic male narrator',
    pitchHz: 90,
  },
  {
    id: 'bassel',
    name: 'باسل (العراق · قوي حاضر)',
    dialect: 'فصحى عراقية',
    description: 'صوت قوي حاضر بوضوح عالٍ للأحاديث الطويلة والمقاطع الدعوية',
    edgeVoice: 'ar-IQ-BasselNeural',
    stylePrompt: 'Strong clear Iraqi Arabic male narrator',
    pitchHz: 103,
  },
  {
    id: 'rami',
    name: 'رامي (لبنان · ناعم متوازن)',
    dialect: 'فصحى لبنانية',
    description: 'نبرة ناعمة متوازنة هادئة مناسبة للسلاسل التعليمية',
    edgeVoice: 'ar-LB-RamiNeural',
    stylePrompt: 'Smooth balanced Lebanese Arabic male narrator',
    pitchHz: 101,
  },
  {
    id: 'omar',
    name: 'عمر (ليبيا · مشرق ودود)',
    dialect: 'فصحى ليبية',
    description: 'صوت مشرق ودود بإيقاع حيوي يناسب المقاطع القصيرة',
    edgeVoice: 'ar-LY-OmarNeural',
    stylePrompt: 'Bright friendly Libyan Arabic male narrator',
    pitchHz: 108,
  },
  {
    id: 'jamal',
    name: 'جمال (المغرب · رصين متّزن)',
    dialect: 'فصحى مغربية',
    description: 'صوت رصين متّزن بإلقاء رسمي واضح للأحاديث والأخبار',
    edgeVoice: 'ar-MA-JamalNeural',
    stylePrompt: 'Formal composed Moroccan Arabic male narrator',
    pitchHz: 97,
  },
  {
    id: 'ismael',
    name: 'إسماعيل (الجزائر · فتِيّ واضح)',
    dialect: 'فصحى جزائرية',
    description: 'صوت فتِيّ واضح بنبرة أعلى مميزة تناسب السلاسل التربوية',
    edgeVoice: 'ar-DZ-IsmaelNeural',
    stylePrompt: 'Young clear Algerian Arabic male narrator',
    pitchHz: 110,
  },
  {
    id: 'hedi',
    name: 'هادي (تونس · هادئ مطمئن)',
    dialect: 'فصحى تونسية',
    description: 'نبرة هادئة مطمئنة بإيقاع منتظم للأذكار والآداب',
    edgeVoice: 'ar-TN-HediNeural',
    stylePrompt: 'Calm soothing Tunisian Arabic male narrator',
    pitchHz: 99,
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
