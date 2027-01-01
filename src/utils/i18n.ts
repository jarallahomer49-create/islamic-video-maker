export type UiLangCode =
  | 'ar'
  | 'en'
  | 'ur'
  | 'fr'
  | 'es'
  | 'tr'
  | 'id'
  | 'de'
  | 'ru'
  | 'bn'
  | 'fa'
  | 'zh'
  | 'ms'
  | 'hi'
  | 'pt'
  | 'it';

export interface LanguageOption {
  code: UiLangCode;
  nativeName: string;
  dir: 'rtl' | 'ltr';
  quranEdition: string; // AlQuran Cloud free translation edition ID
}

export const WORLD_LANGUAGES: LanguageOption[] = [
  { code: 'ar', nativeName: 'العربية', dir: 'rtl', quranEdition: 'en.sahih' },
  { code: 'en', nativeName: 'English', dir: 'ltr', quranEdition: 'en.sahih' },
  { code: 'ur', nativeName: 'اردو', dir: 'rtl', quranEdition: 'ur.jalandhry' },
  { code: 'es', nativeName: 'Español', dir: 'ltr', quranEdition: 'es.cortes' },
  { code: 'fr', nativeName: 'Français', dir: 'ltr', quranEdition: 'fr.hamidullah' },
  { code: 'tr', nativeName: 'Türkçe', dir: 'ltr', quranEdition: 'tr.diyanet' },
  { code: 'id', nativeName: 'Bahasa Indonesia', dir: 'ltr', quranEdition: 'id.indonesian' },
  { code: 'de', nativeName: 'Deutsch', dir: 'ltr', quranEdition: 'de.bubenheim' },
  { code: 'ru', nativeName: 'Русский', dir: 'ltr', quranEdition: 'ru.kuliev' },
  { code: 'bn', nativeName: 'বাংলা', dir: 'ltr', quranEdition: 'bn.bengali' },
  { code: 'fa', nativeName: 'فارسی', dir: 'rtl', quranEdition: 'fa.makarem' },
  { code: 'zh', nativeName: '中文', dir: 'ltr', quranEdition: 'zh.jian' },
  { code: 'ms', nativeName: 'Melayu', dir: 'ltr', quranEdition: 'ms.basmeih' },
  { code: 'hi', nativeName: 'हिन्दी', dir: 'ltr', quranEdition: 'hi.hindi' },
  { code: 'pt', nativeName: 'Português', dir: 'ltr', quranEdition: 'pt.elhayek' },
  { code: 'it', nativeName: 'Italiano', dir: 'ltr', quranEdition: 'it.piccardo' },
];

export const QURAN_TRANSLATION_OPTIONS: Array<{
  edition: string;
  label: string;
  dir: 'rtl' | 'ltr';
}> = [
  { edition: 'en.sahih', label: 'English (Saheeh International)', dir: 'ltr' },
  { edition: 'ur.jalandhry', label: 'اردو (جالندھری)', dir: 'rtl' },
  { edition: 'es.cortes', label: 'Español (Julio Cortés)', dir: 'ltr' },
  { edition: 'fr.hamidullah', label: 'Français (Hamidullah)', dir: 'ltr' },
  { edition: 'tr.diyanet', label: 'Türkçe (Diyanet)', dir: 'ltr' },
  { edition: 'id.indonesian', label: 'Bahasa Indonesia', dir: 'ltr' },
  { edition: 'de.bubenheim', label: 'Deutsch (Bubenheim)', dir: 'ltr' },
  { edition: 'ru.kuliev', label: 'Русский (Кулиев)', dir: 'ltr' },
  { edition: 'bn.bengali', label: 'বাংলা (Bengali)', dir: 'ltr' },
  { edition: 'fa.makarem', label: 'فارسی (مکارم)', dir: 'rtl' },
  { edition: 'zh.jian', label: '中文 (Ma Jian)', dir: 'ltr' },
  { edition: 'ms.basmeih', label: 'Bahasa Melayu', dir: 'ltr' },
  { edition: 'hi.hindi', label: 'हिन्दी (Hindi)', dir: 'ltr' },
  { edition: 'pt.elhayek', label: 'Português (El-Hayek)', dir: 'ltr' },
  { edition: 'it.piccardo', label: 'Italiano (Piccardo)', dir: 'ltr' },
];

export function getLangMeta(code: UiLangCode): LanguageOption {
  return WORLD_LANGUAGES.find((l) => l.code === code) || WORLD_LANGUAGES[0];
}

export function getTranslationDir(edition: string): 'rtl' | 'ltr' {
  return QURAN_TRANSLATION_OPTIONS.find((o) => o.edition === edition)?.dir || 'ltr';
}

export interface UiStrings {
  isArabic: boolean;
  appName: string;
  quranStudio: string;
  hadithStudio: string;
  savedLibrary: string;
  exportMp4: string;
  exporting: string;
  livePreview: string;
  dimensions: string;
  duration: string;
  playPreview: string;
  pausePreview: string;
  prevStep: string;
  nextStep: string;
  startExport: string;
  stepOf: string;
  step1Quran: string;
  step2Bg: string;
  step3Text: string;
  step4Size: string;
  step1Hadith: string;
  step2Voice: string;
  step3HadithStyle: string;

  // Quran Studio Controls
  qStep1Title: string;
  qStep1Sub: string;
  modeSingle: string;
  modeCustom: string;
  modeMulti: string;
  modeFullMushaf: string;
  searchSurahPlaceholder: string;
  selectSurah: string;
  fromSurah: string;
  toSurah: string;
  selectAyahRange: string;
  selectAyahThenAdd: string;
  fullSurahBtn: string;
  ayahUnit: string;
  fromAyah: string;
  toAyah: string;
  addToPlaylist: string;
  playlistOrder: string;
  playlistHint: string;
  playlistEmpty: string;
  reciterLabelPrefix: string;
  reciterLabelSuffix: string;
  previewVoice: string;
  stopPreview: string;
  repeatTitle: string;
  repeatDesc: string;
  repeatByCount: string;
  repeatByDuration: string;
  once: string;
  twice: string;
  times: string;
  timeSingle: string;
  customCount: string;
  minutesShort: string;
  hourSingle: string;
  hoursPlural: string;
  originalLabel: string;
  customDurationLabel: string;
  minutesZeroOriginal: string;
  loadingVerses: string;
  versesConnectedNoGap: string;
  verseWord: string;
  qStep2Title: string;
  qStep2Sub: string;
  qStep3Title: string;
  qStep3Sub: string;
  qStep4Title: string;
  qStep4Sub: string;
  exportFinalMp4: string;

  // Hadith Studio Controls
  hStep1Title: string;
  hStep1Sub: string;
  sourceBookLabel: string;
  hSearchPlaceholder: string;
  searchBtn: string;
  searchingBtn: string;
  randomBtn: string;
  hadithCountFound: string;
  hadithWord: string;
  addAfterPrevHint: string;
  loadingHadithList: string;
  noHadithFound: string;
  addAgain: string;
  addAfter: string;
  prevPage: string;
  nextPage: string;
  pageWord: string;
  ofWord: string;
  hadithQueueTitle: string;
  addHadithPrompt: string;
  separatorToggle: string;
  separatorPreview: string;
  separatorDesc: string;
  sepStyleIntro: string;
  sepStyleSimple: string;
  sepStyleNumbered: string;
  sepIncludeFirst: string;
  hStep2Title: string;
  hStep2Sub: string;
  chooseMaleNarrator: string;
  preparingMaleVoice: string;
  stopVoicePreview: string;
  previewMaleVoice: string;
  speechSpeedLabel: string;
  speedSlow: string;
  speedMedium: string;
  speedFast: string;
  ambientLabel: string;
  ambientNone: string;
  ambientRain: string;
  ambientWind: string;
  hTabBg: string;
  hTabFont: string;
  hTabSize: string;
  exportHadithMp4: string;

  // Background Picker
  bgSearchPlaceholder: string;
  bgHalalNote: string;
  bgTypeVideo: string;
  bgTypeAll: string;
  bgTypeImage: string;
  bgLoopTitle: string;
  bgLoopRotate: string;
  bgLoopRotateDesc: string;
  bgLoopFull: string;
  bgLoopFullDesc: string;
  bgLoopExtend: string;
  bgLoopExtendDesc: string;
  bgLoopSingle: string;
  bgLoopSingleDesc: string;
  overlayDarknessLabel: string;
  add20Random: string;
  selectAllVisible: string;
  availableDirectly: string;
  selectedForLoop: string;
  videoLabel: string;
  photoLabel: string;
  secUnit: string;

  // Typography Panel
  quranFontLabel: string;
  hadithFontLabel: string;
  fontSizeLabel: string;
  verseTextColorLabel: string;
  hadithTextColorLabel: string;
  metaColorQuranLabel: string;
  metaColorHadithLabel: string;
  translationColorLabel: string;
  narratorGradeColorLabel: string;
  customColor: string;
  textPosLabel: string;
  posTop: string;
  posCenter: string;
  posBottom: string;
  toggleShadow: string;
  toggleStroke: string;
  toggleCornerQuran: string;
  toggleCornerHadith: string;
  toggleReciterQuran: string;
  toggleReciterHadith: string;
  toggleTranslation: string;
  translationLangLabel: string;

  // Preview & Modals
  preparingAudio: string;
  videoBadge: string;
  photoBadge: string;
  separatorBadge: string;
  exportModalTitle: string;
  exportModalDesc: string;
  exportQualityLabel: string;
  q1080: string;
  q720: string;
  cancelBtn: string;
  startProcessingMp4: string;
  stopCancelExport: string;
  percentLabel: string;
  chunksLabel: string;
  etaLabel: string;
  closeBtn: string;
  downloadFinalMp4: string;
  exportPartsIntro: string;
  exportPartsFilenamesNote: string;
  exportLayoutLabel: string;
  exportLayoutSeparateTitle: string;
  exportLayoutSeparateHint: string;
  exportLayoutMergedTitle: string;
  exportLayoutMergedHint: string;
  exportLayoutMergedSummary: string;
  exportLayoutSingleTitle: string;
  exportLayoutSingleHint: string;
  exportLayoutSingleBlockedHint: string;
  exportLayoutSingleSummary: string;
  exportPartsCounterLabel: string;
  exportCompletedPartsLabel: string;
  exportLongWarning: string;
  exportSavedToFolderLabel: string;
  exportAutoDownloadsNote: string;
  exportCloudFilesNote: string;
  exportLatestFileLabel: string;
  exportMultipartDoneTitle: string;
  retryBtn: string;
  exportCancelledMsg: string;
  savedDrawerTitle: string;
  noSavedVideos: string;
  noSavedVideosHint: string;
  downloadShort: string;
  savedLocallyNote: string;
  exportNativeDesc: string;
  exportNativeBadge: string;
  exportCloudDesc: string;
  exportCloudBadge: string;
  exportStepsGateTitle: string;
  exportStepsGateHint: string;
  exportReadyLabel: string;
  exportStepDone: string;
  exportFullMushafBgNote: string;
  exportServerFilesNote: string;
  exportDownloadLabel: string;
  exportAspectLabel: string;
  exportAspectVertical: string;
  exportAspectHorizontal: string;
  exportAspectCurrent: string;
  // Account / welcome
  welcomeTitle: string;
  welcomeSubtitle: string;
  welcomeGuest: string;
  welcomeGuestHint: string;
  welcomeLogin: string;
  welcomeSignup: string;
  authUsername: string;
  authPassword: string;
  authLoginSubmit: string;
  authSignupSubmit: string;
  authErrorShort: string;
  authErrorExists: string;
  authErrorWrong: string;
  authErrorNetwork: string;
  authEmail: string;
  authErrorEmail: string;
  authErrorWeak: string;
  authErrorUnconfirmed: string;
  authErrorRate: string;
  authConfirmSent: string;
  fullscreenEnter: string;
  fullscreenExit: string;
  accountBadge: string;
  logoutBtn: string;
  cloudLibraryNote: string;
  localLibraryNote: string;
}

const DEFAULT_AR: UiStrings = {
  isArabic: true,
  appName: 'صانع الفيديوهات الإسلامية',
  quranStudio: 'استوديو القرآن الكريم',
  hadithStudio: 'استوديو الأحاديث النبوية',
  savedLibrary: 'مكتبتي المحلية',
  exportMp4: 'تصدير MP4',
  exporting: 'جاري التصدير...',
  livePreview: 'المعاينة الحية المباشرة',
  dimensions: 'الأبعاد',
  duration: 'المدة',
  playPreview: 'تشغيل المعاينة',
  pausePreview: 'إيقاف مؤقت',
  prevStep: 'الخطوة السابقة',
  nextStep: 'الخطوة التالية',
  startExport: 'ابدأ التصدير',
  stepOf: 'الخطوة',
  step1Quran: 'الآيات والقارئ',
  step2Bg: 'الخلفيات الذكية',
  step3Text: 'النص والخطوط',
  step4Size: 'المقاس والتصدير',
  step1Hadith: 'مكتبة الأحاديث',
  step2Voice: 'الصوت الرجالي',
  step3HadithStyle: 'الخلفية والخط والمقاس',

  qStep1Title: 'الخطوة 1: اختيار الآيات والقارئ',
  qStep1Sub: 'تلاوة متصلة بدون تقطيع مع مزامنة رسمية دقيقة بالملي ثانية لكل آية',
  modeSingle: 'سورة محددة',
  modeCustom: 'قائمة بالترتيب',
  modeMulti: 'سور متتالية',
  modeFullMushaf: 'المصحف كاملاً',
  searchSurahPlaceholder: 'ابحث باسم السورة أو رقمها (مثال: الكهف، يس، 18)...',
  selectSurah: 'اختر السورة',
  fromSurah: 'من السورة',
  toSurah: 'إلى السورة',
  selectAyahRange: 'تحديد نطاق الآيات',
  selectAyahThenAdd: 'تحديد الآيات ثم إضافتها للقائمة',
  fullSurahBtn: 'السورة كاملة',
  ayahUnit: 'آية',
  fromAyah: 'من آية رقم',
  toAyah: 'إلى آية رقم',
  addToPlaylist: 'إضافة للقائمة',
  playlistOrder: 'ترتيب التشغيل',
  playlistHint: 'رتّب السور كما تريد قبل التكرار',
  playlistEmpty: 'أضف سورة واحدة أو أكثر لبناء قائمتك بالترتيب',
  reciterLabelPrefix: 'الشيخ القارئ',
  reciterLabelSuffix: 'قارئاً بصوته الأصلي المعتمد',
  previewVoice: 'تجربة الصوت',
  stopPreview: 'إيقاف',
  repeatTitle: 'تكرار التلاوة والخلفيات',
  repeatDesc: 'يكرّر الآيات أو قائمة السور بالترتيب مع كل الفيديوهات والصور المختارة معاً',
  repeatByCount: 'التكرار بعدد المرات',
  repeatByDuration: 'التكرار بالدقائق والساعات',
  once: 'مرة واحدة',
  twice: 'مرتان',
  times: 'مرات',
  timeSingle: 'مرة',
  customCount: 'عدد مخصص:',
  minutesShort: 'د',
  hourSingle: 'ساعة',
  hoursPlural: 'ساعات',
  originalLabel: 'الأصلية',
  customDurationLabel: 'مدة مخصصة (بالدقائق):',
  minutesZeroOriginal: 'دقيقة (0 = الأصلية)',
  loadingVerses: 'جاري جلب الآيات والتوقيتات الرسمية...',
  versesConnectedNoGap: 'آية متصلة بدون فواصل',
  verseWord: 'آية',
  qStep2Title: 'الخطوة 2: مكتبة الخلفيات المتحركة النقية',
  qStep2Sub: 'آلاف الفيديوهات الطبيعية الهادئة النقية (بدون أي محتوى غير لائق) وتظهر مباشرة في المعاينة',
  qStep3Title: 'الخطوة 3: الخطوط والألوان والترجمة واسم الشيخ',
  qStep3Sub: 'اختر أي لون بما فيه الأسود، وأضف اسم الشيخ القارئ وترجمة الآية بـ 15 لغة عالمية',
  qStep4Title: 'الخطوة 4: مقاس الفيديو وجودة التصدير',
  qStep4Sub: 'اختر من بين 8 مقاسات جاهزة لجميع منصات التواصل الاجتماعي',
  exportFinalMp4: 'تصدير الفيديو النهائي (MP4)',

  hStep1Title: 'الخطوة 1: موسوعة الأحاديث النبوية المعتمدة',
  hStep1Sub: 'أكثر من 50,000 حديث نبوي موثق من 17 كتاباً من كتب السنة المعتمدة مع الفواصل الصوتية',
  sourceBookLabel: 'المصدر / الكتاب',
  hSearchPlaceholder: 'ابحث بدون تشكيل: الصبر، بر الوالدين، الصدق...',
  searchBtn: 'بحث',
  searchingBtn: 'بحث...',
  randomBtn: 'عشوائي',
  hadithCountFound: 'عدد الأحاديث الفعلية في هذه القائمة:',
  hadithWord: 'حديث',
  addAfterPrevHint: 'اضغط لإضافته مباشرة بعد الحديث السابق',
  loadingHadithList: 'جاري جلب الأحاديث من كتب السنة المعتمدة...',
  noHadithFound: 'لم يتم العثور على نتائج مطابقة. جرّب كلمة أخرى.',
  addAgain: 'إضافة مرة أخرى',
  addAfter: 'إضافة بعده',
  prevPage: 'السابق',
  nextPage: 'التالي',
  pageWord: 'صفحة',
  ofWord: 'من',
  hadithQueueTitle: 'سلسلة الأحاديث بالترتيب',
  addHadithPrompt: 'أضف حديثاً من القائمة أعلاه للبدء.',
  separatorToggle: 'فاصل صوتي ومرئي بين الأحاديث',
  separatorPreview: 'اسمع مثالاً',
  separatorDesc: 'ينطق الراوي شاشة انتقالية ذهبية أنيقة بين كل حديث والذي يليه (مثل: «والآن مع الحديث الثاني»).',
  sepStyleIntro: 'والآن مع الحديث الثاني',
  sepStyleSimple: 'الحديث الثاني',
  sepStyleNumbered: 'الحديث رقم 2',
  sepIncludeFirst: 'إضافة فاصل «الحديث الأول» في بداية أول حديث أيضاً',
  hStep2Title: 'الخطوة 2: أصوات رجالية عربية مجانية للأبد (Edge TTS)',
  hStep2Sub: '8 أصوات رجالية عربية فقط عبر Edge TTS المجاني للأبد — بدون أي أصوات نسائية وبدون أي اشتراك',
  chooseMaleNarrator: 'اختر الراوي الرجالي',
  preparingMaleVoice: 'جاري تجهيز الصوت الرجالي...',
  stopVoicePreview: 'إيقاف تجربة الصوت',
  previewMaleVoice: 'تجربة قراءة الراوي المختار',
  speechSpeedLabel: 'سرعة الإلقاء',
  speedSlow: 'بطيئة',
  speedMedium: 'متوسطة',
  speedFast: 'سريعة',
  ambientLabel: 'مؤثرات طبيعية هادئة في الخلفية (اختيارية)',
  ambientNone: 'بدون مؤثرات',
  ambientRain: 'مطر خفيف',
  ambientWind: 'رياح هادئة',
  hTabBg: 'الخلفيات',
  hTabFont: 'الخطوط والألوان',
  hTabSize: 'المقاس والتصدير',
  exportHadithMp4: 'تصدير فيديو الحديث (MP4)',

  bgSearchPlaceholder: 'ابحث: مطر، شلال، بحر، سماء، ليل، غابة، جبال، صحراء...',
  bgHalalNote:
    'الخلفيات مفلترة تلقائياً: طبيعة فقط — بدون أشخاص أو نساء أو موسيقى أو رموز أديان أخرى أو حيوانات محرمة.',
  bgTypeVideo: 'فيديو متحرك',
  bgTypeAll: 'الكل',
  bgTypeImage: 'صور طبيعية',
  bgLoopTitle: 'نظام تشغيل وتكرار الخلفيات (حتى 20 ساعة)',
  bgLoopRotate: 'تبديل مستمر (حتى 20 ساعة)',
  bgLoopRotateDesc: 'ينتقل بسلاسة بين المشاهد المختارة ويعيدها بشكل لا نهائي',
  bgLoopFull: 'كامل لكامل (بدون تكرار)',
  bgLoopFullDesc: 'يعرض كل فيديو تختاره بمدته الأصلية كاملة من بدايته لنهايته ثم ينتقل للفيديو التالي بالترتيب بدون قص أو تكرار',
  bgLoopExtend: 'تمدد تلقائي بعدد المشاهد',
  bgLoopExtendDesc: 'يوزّع المشاهد المختارة بالتساوي على كامل مدة الفيديو',
  bgLoopSingle: 'خلفية واحدة ممددة للنهاية',
  bgLoopSingleDesc: 'يبقى على خلفية واحدة هادئة حتى آخر لحظة',
  overlayDarknessLabel: 'إعتام الخلفية لوضوح النص',
  add20Random: 'إضافة 20 فيديو عشوائي',
  selectAllVisible: 'تحديد كل المعروض',
  availableDirectly: 'المتوفر مباشرة:',
  selectedForLoop: 'المختار للتكرار:',
  videoLabel: 'فيديو',
  photoLabel: 'صورة',
  secUnit: 'ث',

  quranFontLabel: 'الخط القرآني',
  hadithFontLabel: 'خط عرض الحديث',
  fontSizeLabel: 'حجم الخط',
  verseTextColorLabel: 'لون نص الآية',
  hadithTextColorLabel: 'لون نص الحديث',
  metaColorQuranLabel: 'لون اسم السورة ورقم الآية واسم الشيخ',
  metaColorHadithLabel: 'لون اسم الكتاب ورقم الشريحة والراوي',
  translationColorLabel: 'لون نص الترجمة أسفل الآية',
  narratorGradeColorLabel: 'لون اسم الصحابي ودرجة الحديث',
  customColor: 'مخصص',
  textPosLabel: 'موقع النص على الشاشة',
  posTop: 'أعلى',
  posCenter: 'وسط الشاشة',
  posBottom: 'أسفل',
  toggleShadow: 'إضافة ظل للنص لوضوح أعلى',
  toggleStroke: 'إضافة إطار خارجي (Stroke)',
  toggleCornerQuran: 'عرض اسم السورة ورقم الآية في الزاوية',
  toggleCornerHadith: 'عرض اسم الكتاب ورقم الشريحة في الزاوية',
  toggleReciterQuran: 'عرض اسم الشيخ القارئ على الفيديو',
  toggleReciterHadith: 'عرض اسم الراوي الصوتي على الفيديو',
  toggleTranslation: 'عرض ترجمة الآية بلغة أخرى أسفل النص العربي',
  translationLangLabel: 'لغة الترجمة أسفل الآية (15 لغة عالمية)',

  preparingAudio: 'جاري تجهيز الصوت...',
  videoBadge: 'فيديو متحرك',
  photoBadge: 'صورة',
  separatorBadge: 'فاصل',
  exportModalTitle: 'تصدير الفيديو النهائي (MP4)',
  exportModalDesc: 'تتم معالجة الفيديو محلياً داخل متصفحك بنظام المعالجة المجزأة الذكية للحفاظ على استقرار الذاكرة حتى في المقاطع الطويلة جداً.',
  exportQualityLabel: 'دقة المعالجة والتصدير',
  q1080: '1080p فائق الدقة',
  q720: '720p تصدير أسرع',
  cancelBtn: 'إلغاء',
  startProcessingMp4: 'بدء معالجة الفيديو MP4',
  stopCancelExport: 'إيقاف وإلغاء التصدير',
  percentLabel: 'النسبة:',
  chunksLabel: 'الأجزاء:',
  etaLabel: 'المتبقي:',
  closeBtn: 'إغلاق',
  downloadFinalMp4: 'تحميل الفيديو النهائي بصيغة MP4',
  exportPartsIntro:
    'سيتم تصدير المحتوى الطويل كملفات MP4 مستقلة ({count} ملف) — سورة لكل ملف — وتُحفظ تباعاً دون تجميعها في ملف واحد ضخم.',
  exportPartsFilenamesNote:
    'يمكنك اختيار مجلد لحفظ كل الملفات فيه، وإن لم يتوفر ذلك سيبدأ تنزيل كل ملف تلقائياً فور اكتماله.',
  exportLayoutLabel: 'طريقة الحفظ',
  exportLayoutSeparateTitle: 'ملف مستقل لكل سورة',
  exportLayoutSeparateHint:
    '{count} ملف MP4 — كل سورة بملف يحمل اسمها (مثل: سورة الفاتحة.mp4) ويُنزَّل فور اكتماله',
  exportLayoutMergedTitle: 'ملفات مدمجة (سور متعددة في كل ملف)',
  exportLayoutMergedHint: '{count} ملف فقط — كل ملف يجمع عدة سور متتالية (نحو 30 دقيقة لكل ملف)',
  exportLayoutMergedSummary:
    'سيتم إنشاء {count} ملف MP4، كل ملف يجمع عدة سور كاملة مع تلاوتها المكتوبة — تُحفظ الملفات تباعاً.',
  exportLayoutSingleTitle: 'فيديو واحد كامل',
  exportLayoutSingleHint: 'ملف MP4 واحد بكل المحتوى ({size})',
  exportLayoutSingleBlockedHint:
    'غير متاح حالياً: الحجم المتوقع {size} أكبر من قدرة المتصفح على إنشائه بأمان — اختر «ملفات مدمجة» أو «ملف مستقل لكل سورة»',
  exportLayoutSingleSummary:
    'سيتم إنشاء ملف MP4 واحد يحتوي على كل السور المحددة مع التلاوة المكتوبة ({size}). أبقِ الصفحة مفتوحة حتى ينتهي الدمج.',
  exportPartsCounterLabel: 'الملفات:',
  exportCompletedPartsLabel: 'الملفات المكتملة:',
  exportLongWarning:
    'تنبيه: التصدير الطويل جداً (مثل المصحف الكامل) يستغرق عدة دقائق على الخادم، لذا أبقِ الصفحة مفتوحة حتى ينتهي. يمكنك أيضاً تصدير نطاق محدد (سورة أو عدة سور) لنتيجة أسرع.',
  exportSavedToFolderLabel: 'تم حفظ الملفات في المجلد:',
  exportAutoDownloadsNote:
    'بدأ تنزيل كل ملف تلقائياً عند اكتماله. إذا منع المتصفح التنزيلات المتعددة فاسمح بها من شريط العنوان.',
  exportCloudFilesNote:
    'الملفات جاهزة على السيرفر السحابي للتحميل المباشر وتُحذف تلقائياً بعد 24 ساعة — نزّل كل ملف من القائمة أدناه.',
  exportLatestFileLabel: 'تحميل أحدث ملف: {name}',
  exportMultipartDoneTitle: 'اكتمل التصدير: {count} ملف MP4',
  retryBtn: 'إعادة المحاولة',
  exportCancelledMsg: 'تم إلغاء عملية التصدير',
  savedDrawerTitle: 'مكتبة الفيديوهات المحفوظة محلياً',
  noSavedVideos: 'لا توجد فيديوهات محفوظة محلياً حتى الآن.',
  noSavedVideosHint: 'ستظهر هنا تلقائياً كافة الفيديوهات التي تقوم بتصديرها وحفظها.',
  downloadShort: 'تحميل',
  savedLocallyNote: 'الفيديوهات مخزنة محلياً في متصفحك لسهولة الوصول والتحميل في أي وقت.',
  exportNativeDesc:
    'تتم معالجة الفيديو على الخادم بمحرك FFmpeg الأصلي (أسرع بعشرات المرات من المتصفح) مع إمكانية تصدير المصحف الكامل في ملف MP4 واحد.',
  exportNativeBadge: 'تصدير فائق السرعة — محرك FFmpeg أصلي على الخادم',
  exportCloudDesc:
    'يتم إنشاء الفيديو في الخلفية على سيرفرات GitHub Actions المجانية، فيبقى الموقع سريعاً على جوالك ويظهر زر التحميل المباشر بمجرد اكتمال التصدير.',
  exportCloudBadge: 'تصدير سحابي في الخلفية — GitHub Actions',
  exportStepsGateTitle: 'أكمل الخطوات أولاً',
  exportStepsGateHint:
    'لا يمكن بدء التصدير إلا بعد إكمال الخطوات من 1 إلى 4 للتأكد من مراجعة جميع الإعدادات.',
  exportReadyLabel: 'تمت مراجعة جميع الإعدادات — التصدير جاهز',
  exportStepDone: 'مكتملة',
  exportFullMushafBgNote:
    'سيتم تطبيق الخلفيات المختارة هنا على جميع سور المصحف الكامل (114 سورة) أثناء التصدير.',
  exportServerFilesNote:
    'تُجهَّز الملفات على الخادم بسرعة، ثم تُحفظ في المجلد الذي تختاره أو تُنزَّل تلقائياً واحداً تلو الآخر.',
  exportDownloadLabel: 'تحميل',
  exportAspectLabel: 'أبعاد الفيديو',
  exportAspectVertical: 'طولي 9:16',
  exportAspectHorizontal: 'عرضي 16:9',
  exportAspectCurrent: 'المقاس المختار: {ratio}',
  welcomeTitle: 'مرحباً بك في صانع الفيديوهات الإسلامية',
  welcomeSubtitle: 'ابدأ كضيف محلي فوراً، أو أنشئ حساباً لحفظ أعمالك والرجوع إليها.',
  welcomeGuest: 'ضيف محلي',
  welcomeGuestHint: 'استخدم الاستوديو مباشرة بدون حساب. تُحفظ أعمالك في هذا المتصفح فقط.',
  welcomeLogin: 'تسجيل دخول',
  welcomeSignup: 'إنشاء حساب',
  authUsername: 'الاسم',
  authPassword: 'كلمة المرور',
  authLoginSubmit: 'دخول',
  authSignupSubmit: 'إنشاء الحساب',
  authErrorShort: 'الاسم وكلمة المرور مطلوبان (كلمة المرور 4 أحرف على الأقل).',
  authErrorExists: 'يوجد حساب مسجّل بهذه البيانات بالفعل. جرّب تسجيل الدخول.',
  authErrorWrong: 'الاسم أو كلمة المرور غير صحيحة.',
  authErrorNetwork: 'تعذر الوصول إلى السيرفر. تحقق من الاتصال ثم أعد المحاولة.',
  authEmail: 'البريد الإلكتروني',
  authErrorEmail: 'أدخل بريداً إلكترونياً صحيحاً.',
  authErrorWeak: 'كلمة المرور قصيرة أو ضعيفة (6 أحرف على الأقل).',
  authErrorUnconfirmed: 'لم يتم تأكيد البريد بعد. افتح رابط التأكيد المرسل إلى بريدك ثم سجّل الدخول.',
  authErrorRate: 'محاولات كثيرة خلال وقت قصير. انتظر قليلاً ثم أعد المحاولة.',
  authConfirmSent: 'أرسلنا رابط تأكيد إلى بريدك. افتحه ثم سجّل الدخول هنا.',
  fullscreenEnter: 'ملء الشاشة',
  fullscreenExit: 'خروج من ملء الشاشة',
  accountBadge: 'الحساب',
  logoutBtn: 'خروج',
  cloudLibraryNote: 'أنت داخل بحسابك — تظهر مكتبة عملك فقط بدون المكتبة المحلية.',
  localLibraryNote: 'وضع الضيف — تُحفظ أعمالك محلياً في هذا المتصفح.',
};

const DEFAULT_EN: UiStrings = {
  isArabic: false,
  appName: 'Islamic Video Maker',
  quranStudio: 'Quran Studio',
  hadithStudio: 'Hadith Studio',
  savedLibrary: 'My Videos',
  exportMp4: 'Export MP4',
  exporting: 'Exporting...',
  livePreview: 'Live Preview',
  dimensions: 'Size',
  duration: 'Duration',
  playPreview: 'Play Preview',
  pausePreview: 'Pause',
  prevStep: 'Previous',
  nextStep: 'Next Step',
  startExport: 'Start Export',
  stepOf: 'Step',
  step1Quran: 'Verses & Reciter',
  step2Bg: 'Backgrounds',
  step3Text: 'Text & Colors',
  step4Size: 'Size & Export',
  step1Hadith: 'Hadith Library',
  step2Voice: 'Male Narrator',
  step3HadithStyle: 'Style & Export',

  qStep1Title: 'Step 1: Choose Verses & Reciter',
  qStep1Sub: 'Gapless continuous recitation synced precisely to every Ayah in milliseconds',
  modeSingle: 'Single Surah',
  modeCustom: 'Ordered List',
  modeMulti: 'Consecutive Surahs',
  modeFullMushaf: 'Full Mushaf',
  searchSurahPlaceholder: 'Search by Surah name or number (e.g., Kahf, 18)...',
  selectSurah: 'Choose Surah',
  fromSurah: 'From Surah',
  toSurah: 'To Surah',
  selectAyahRange: 'Ayah Range',
  selectAyahThenAdd: 'Select Ayahs & add to ordered list',
  fullSurahBtn: 'Full Surah',
  ayahUnit: 'Ayahs',
  fromAyah: 'From Ayah',
  toAyah: 'To Ayah',
  addToPlaylist: 'Add to Playlist',
  playlistOrder: 'Playlist Order',
  playlistHint: 'Reorder Surahs before looping',
  playlistEmpty: 'Add one or more Surahs to build your playlist',
  reciterLabelPrefix: 'Reciter',
  reciterLabelSuffix: 'verified reciters (authentic audio)',
  previewVoice: 'Sample',
  stopPreview: 'Stop',
  repeatTitle: 'Loop Recitation & Backgrounds',
  repeatDesc: 'Repeats your verses/playlist alongside all selected background clips',
  repeatByCount: 'Repeat by Count',
  repeatByDuration: 'Repeat by Minutes / Hours',
  once: '1× Once',
  twice: '2× Twice',
  times: 'times',
  timeSingle: '×',
  customCount: 'Custom count:',
  minutesShort: 'm',
  hourSingle: 'Hour',
  hoursPlural: 'Hours',
  originalLabel: 'Original',
  customDurationLabel: 'Custom length (min):',
  minutesZeroOriginal: 'min (0 = Original)',
  loadingVerses: 'Loading verses & official timings...',
  versesConnectedNoGap: 'verses gapless synced',
  verseWord: 'verses',
  qStep2Title: 'Step 2: Pure Nature Motion Backgrounds',
  qStep2Sub: 'Thousands of calm pure nature videos updating the live preview immediately',
  qStep3Title: 'Step 3: Fonts, Colors, Reciter & Translation',
  qStep3Sub: 'Choose any color including black, show Sheikh name, and 15 global translations',
  qStep4Title: 'Step 4: Video Size & Export',
  qStep4Sub: 'Pick from 8 ready aspect ratios for every social platform',
  exportFinalMp4: 'Export Final Video (MP4)',

  hStep1Title: 'Step 1: Verified Hadith Encyclopedia',
  hStep1Sub: 'Over 50,000 authentic Hadiths from 17 classic Sunni books with narrator transitions',
  sourceBookLabel: 'Collection / Book',
  hSearchPlaceholder: 'Search Arabic keyword: الصبر، الصدق...',
  searchBtn: 'Search',
  searchingBtn: 'Searching...',
  randomBtn: 'Random',
  hadithCountFound: 'Matching Hadiths:',
  hadithWord: 'Hadiths',
  addAfterPrevHint: 'Click to append after previous Hadith',
  loadingHadithList: 'Loading authentic Hadith books...',
  noHadithFound: 'No matching Hadiths found. Try another keyword.',
  addAgain: 'Add Again',
  addAfter: 'Add',
  prevPage: 'Prev',
  nextPage: 'Next',
  pageWord: 'Page',
  ofWord: 'of',
  hadithQueueTitle: 'Hadith Sequence',
  addHadithPrompt: 'Add a Hadith above to get started.',
  separatorToggle: 'Spoken & Visual Hadith Separator',
  separatorPreview: 'Preview Voice',
  separatorDesc: 'Speaks an elegant golden transition screen between each Hadith (e.g. "Now the Second Hadith").',
  sepStyleIntro: 'Now the 2nd Hadith',
  sepStyleSimple: 'The 2nd Hadith',
  sepStyleNumbered: 'Hadith No. 2',
  sepIncludeFirst: 'Also announce "The First Hadith" at the start',
  hStep2Title: 'Step 2: Free-Forever Arabic Male Voices (Edge TTS)',
  hStep2Sub: '8 crisp Arabic male voices — smooth full-hadith narration with zero subscription',
  chooseMaleNarrator: 'Select Male Narrator',
  preparingMaleVoice: 'Preparing male voice...',
  stopVoicePreview: 'Stop Preview',
  previewMaleVoice: 'Preview Selected Narrator',
  speechSpeedLabel: 'Narration Speed',
  speedSlow: 'Slow',
  speedMedium: 'Medium',
  speedFast: 'Fast',
  ambientLabel: 'Optional Soft Nature Ambience',
  ambientNone: 'None',
  ambientRain: 'Light Rain',
  ambientWind: 'Gentle Wind',
  hTabBg: 'Backgrounds',
  hTabFont: 'Fonts & Colors',
  hTabSize: 'Size & Export',
  exportHadithMp4: 'Export Hadith Video (MP4)',

  bgSearchPlaceholder: 'Search: rain, waterfall, ocean, sky, night, forest, desert...',
  bgHalalNote:
    'Backgrounds are auto-filtered: pure nature only — no people, women, music, non-Islamic symbols, or forbidden animals.',
  bgTypeVideo: 'Motion Videos',
  bgTypeAll: 'All',
  bgTypeImage: 'Nature Photos',
  bgLoopTitle: 'Background Playback & Loop Mode (up to 20h)',
  bgLoopRotate: 'Continuous Rotation (up to 20h)',
  bgLoopRotateDesc: 'Smoothly cycles through selected scenes continuously',
  bgLoopFull: 'Full-to-Full (No Repeat)',
  bgLoopFullDesc: 'Plays each chosen video clip in full from start to finish in order without cutting or repeating',
  bgLoopExtend: 'Auto-Extend by Scene Count',
  bgLoopExtendDesc: 'Distributes selected clips evenly across the full video length',
  bgLoopSingle: 'Single Background Hold',
  bgLoopSingleDesc: 'Stays calmly on one chosen scene until the end',
  overlayDarknessLabel: 'Background Darkening for Clarity',
  add20Random: 'Add 20 Random Videos',
  selectAllVisible: 'Select All Shown',
  availableDirectly: 'Loaded directly:',
  selectedForLoop: 'Selected:',
  videoLabel: 'Video',
  photoLabel: 'Photo',
  secUnit: 's',

  quranFontLabel: 'Quranic Font',
  hadithFontLabel: 'Hadith Font',
  fontSizeLabel: 'Font Size',
  verseTextColorLabel: 'Verse Text Color',
  hadithTextColorLabel: 'Hadith Text Color',
  metaColorQuranLabel: 'Surah, Ayah & Reciter Name Color',
  metaColorHadithLabel: 'Book, Slide & Narrator Label Color',
  translationColorLabel: 'Translation Text Color',
  narratorGradeColorLabel: 'Companion & Grade Color',
  customColor: 'Custom',
  textPosLabel: 'Text Position on Screen',
  posTop: 'Top',
  posCenter: 'Center',
  posBottom: 'Bottom',
  toggleShadow: 'Add Text Drop Shadow',
  toggleStroke: 'Add Outer Text Stroke',
  toggleCornerQuran: 'Show Surah & Ayah Number in Corner',
  toggleCornerHadith: 'Show Book & Slide Number in Corner',
  toggleReciterQuran: 'Show Sheikh Reciter Name on Video',
  toggleReciterHadith: 'Show Male Narrator Name on Video',
  toggleTranslation: 'Show Translation Below Arabic Verse',
  translationLangLabel: 'Translation Language (15 World Languages)',

  preparingAudio: 'Preparing audio...',
  videoBadge: 'Video',
  photoBadge: 'Photo',
  separatorBadge: 'Separator',
  exportModalTitle: 'Export Final Video (MP4)',
  exportModalDesc: 'Video is rendered locally in your browser using smart chunked processing for long sessions.',
  exportQualityLabel: 'Export Resolution',
  q1080: '1080p Full HD',
  q720: '720p Faster Export',
  cancelBtn: 'Cancel',
  startProcessingMp4: 'Start MP4 Export',
  stopCancelExport: 'Stop & Cancel Export',
  percentLabel: 'Progress:',
  chunksLabel: 'Chunks:',
  etaLabel: 'Remaining:',
  closeBtn: 'Close',
  downloadFinalMp4: 'Download Final MP4',
  exportPartsIntro:
    'Long content is exported as separate MP4 files ({count} files) — one file per surah — saved one after another instead of one huge file.',
  exportPartsFilenamesNote:
    'You can choose a folder to save all files into; otherwise each file downloads automatically as soon as it finishes.',
  exportLayoutLabel: 'Save mode',
  exportLayoutSeparateTitle: 'One file per surah',
  exportLayoutSeparateHint:
    '{count} MP4 files — each surah is named after itself (e.g. سورة الفاتحة.mp4) and downloads as soon as it finishes',
  exportLayoutMergedTitle: 'Merged files (several surahs per file)',
  exportLayoutMergedHint: '{count} files only — each file joins several consecutive surahs (about 30 minutes each)',
  exportLayoutMergedSummary:
    '{count} MP4 files will be created, each joining several complete surahs with their written recitation — saved one after another.',
  exportLayoutSingleTitle: 'One complete video',
  exportLayoutSingleHint: 'A single MP4 with all content ({size})',
  exportLayoutSingleBlockedHint:
    'Not available: the estimated size ({size}) is beyond what the browser can build safely — use "Merged files" or "One file per surah"',
  exportLayoutSingleSummary:
    'A single MP4 with all selected surahs and their written recitation ({size}) will be created. Keep the page open until merging finishes.',
  exportPartsCounterLabel: 'Files:',
  exportCompletedPartsLabel: 'Completed files:',
  exportLongWarning:
    'Heads-up: very long exports (such as the full Mushaf) take several minutes on the server, so keep the page open until done. You can also export a specific range for a faster result.',
  exportSavedToFolderLabel: 'Saved files to folder:',
  exportAutoDownloadsNote:
    'Each file started downloading automatically when it finished. If the browser blocked multiple downloads, allow them from the address bar.',
  exportCloudFilesNote:
    'The files are ready on the cloud server for direct download and are removed automatically after 24 hours — download each file from the list below.',
  exportLatestFileLabel: 'Download latest file: {name}',
  exportMultipartDoneTitle: 'Export complete: {count} MP4 files',
  retryBtn: 'Retry',
  exportCancelledMsg: 'Export cancelled',
  savedDrawerTitle: 'Locally Saved Videos',
  noSavedVideos: 'No locally saved videos yet.',
  noSavedVideosHint: 'All exported videos appear here automatically for re-download.',
  downloadShort: 'Download',
  savedLocallyNote: 'Videos are stored locally in your browser.',
  exportNativeDesc:
    'Video is processed on the server with native FFmpeg (tens of times faster than the browser), including exporting the full Mushaf as one MP4 file.',
  exportNativeBadge: 'Ultra-fast export — native server-side FFmpeg engine',
  exportCloudDesc:
    'The video is rendered in the background on free GitHub Actions servers, so the site stays fast on your phone and the direct download button appears as soon as the export finishes.',
  exportCloudBadge: 'Cloud background export — GitHub Actions',
  exportStepsGateTitle: 'Complete the steps first',
  exportStepsGateHint:
    'Export unlocks only after completing steps 1 to 4 so every setting is verified.',
  exportReadyLabel: 'All settings reviewed — ready to export',
  exportStepDone: 'Done',
  exportFullMushafBgNote:
    'The backgrounds chosen here are applied to all 114 surahs of the full Mushaf during export.',
  exportServerFilesNote:
    'Files are prepared fast on the server, then saved into your chosen folder or downloaded one after another.',
  exportDownloadLabel: 'Download',
  exportAspectLabel: 'Video size',
  exportAspectVertical: 'Vertical 9:16',
  exportAspectHorizontal: 'Horizontal 16:9',
  exportAspectCurrent: 'Selected size: {ratio}',
  welcomeTitle: 'Welcome to Islamic Video Maker',
  welcomeSubtitle: 'Start instantly as a local guest, or create an account to keep your work.',
  welcomeGuest: 'Local guest',
  welcomeGuestHint: 'Use the studio right away with no account. Work is saved in this browser only.',
  welcomeLogin: 'Log in',
  welcomeSignup: 'Create account',
  authUsername: 'Name',
  authPassword: 'Password',
  authLoginSubmit: 'Log in',
  authSignupSubmit: 'Create account',
  authErrorShort: 'Name and password are required (password at least 4 characters).',
  authErrorExists: 'An account with these details already exists. Try logging in.',
  authErrorWrong: 'Incorrect name or password.',
  authErrorNetwork: 'Could not reach the server. Check your connection and try again.',
  authEmail: 'Email',
  authErrorEmail: 'Enter a valid email address.',
  authErrorWeak: 'Password is too short or weak (at least 6 characters).',
  authErrorUnconfirmed: 'Email not confirmed yet. Open the confirmation link sent to your inbox, then log in.',
  authErrorRate: 'Too many attempts in a short time. Wait a moment and try again.',
  authConfirmSent: 'We sent a confirmation link to your email. Open it, then log in here.',
  fullscreenEnter: 'Fullscreen',
  fullscreenExit: 'Exit fullscreen',
  accountBadge: 'Account',
  logoutBtn: 'Log out',
  cloudLibraryNote: 'You are signed in — only your work library is shown, no local library.',
  localLibraryNote: 'Guest mode — your work is saved locally in this browser.',
};

function mergeEn(patch: Partial<UiStrings>): UiStrings {
  return { ...DEFAULT_EN, ...patch };
}

const TRANSLATIONS: Record<UiLangCode, UiStrings> = {
  ar: DEFAULT_AR,
  en: DEFAULT_EN,
  tr: mergeEn({
    appName: 'İslami Video Oluşturucu',
    quranStudio: 'Kur’an Stüdyosu',
    hadithStudio: 'Hadis Stüdyosu',
    savedLibrary: 'Videolarım',
    exportMp4: 'MP4 İndir',
    exporting: 'İndiriliyor...',
    livePreview: 'Canlı Önizleme',
    dimensions: 'Boyut',
    duration: 'Süre',
    playPreview: 'Oynat',
    pausePreview: 'Duraklat',
    prevStep: 'Önceki',
    nextStep: 'Sonraki',
    startExport: 'Dışa Aktar',
    stepOf: 'Adım',
    step1Quran: 'Ayet & Hafız',
    step2Bg: 'Arka Plan',
    step3Text: 'Metin & Renk',
    step4Size: 'Boyut & İndir',
    step1Hadith: 'Hadisler',
    step2Voice: 'Erkek Ses',
    step3HadithStyle: 'Stil & Boyut',

    qStep1Title: 'Adım 1: Ayet ve Hafız Seçimi',
    qStep1Sub: 'Her ayetle milisaniye hassasiyetinde kesintisiz tilavet senkronizasyonu',
    modeSingle: 'Tek Sure',
    modeCustom: 'Sıralı Liste',
    modeMulti: 'Ardışık Sureler',
    modeFullMushaf: 'Tüm Mushaf',
    searchSurahPlaceholder: 'Sure adı veya numarası ara (örn. Kehf, 18)...',
    selectSurah: 'Sure Seçin',
    fromSurah: 'Başlangıç Suresi',
    toSurah: 'Bitiş Suresi',
    selectAyahRange: 'Ayet Aralığı',
    selectAyahThenAdd: 'Ayetleri seçip sıraya ekleyin',
    fullSurahBtn: 'Tüm Sure',
    ayahUnit: 'Ayet',
    fromAyah: 'Başlangıç Ayeti',
    toAyah: 'Bitiş Ayeti',
    addToPlaylist: 'Listeye Ekle',
    playlistOrder: 'Oynatma Sırası',
    playlistHint: 'Tekrarlamadan önce sureleri sıralayın',
    playlistEmpty: 'Listenizi oluşturmak için bir veya daha fazla sure ekleyin',
    reciterLabelPrefix: 'Hafız / Kari',
    reciterLabelSuffix: 'onaylı kıraat',
    previewVoice: 'Sesi Dene',
    stopPreview: 'Durdur',
    repeatTitle: 'Tilavet ve Arka Plan Tekrarı',
    repeatDesc: 'Ayetleri veya sure listesini seçili arka plan videolarıyla birlikte tekrarlar',
    repeatByCount: 'Tekrar Sayısına Göre',
    repeatByDuration: 'Dakika / Saate Göre',
    once: '1 Kez',
    twice: '2 Kez',
    times: 'Kez',
    timeSingle: 'Kez',
    customCount: 'Özel sayı:',
    minutesShort: 'dk',
    hourSingle: 'Saat',
    hoursPlural: 'Saat',
    originalLabel: 'Orijinal',
    customDurationLabel: 'Özel süre (dk):',
    minutesZeroOriginal: 'dk (0 = Orijinal)',
    loadingVerses: 'Ayetler ve resmi zamanlamalar yükleniyor...',
    versesConnectedNoGap: 'kesintisiz ayet',
    verseWord: 'ayet',
    qStep2Title: 'Adım 2: Huzurlu Doğa Hareketli Arka Planlar',
    qStep2Sub: 'Binlerce sakin doğa videosu canlı önizlemede anında görünür',
    qStep3Title: 'Adım 3: Yazı Tipi, Renkler, Hafız Adı ve Meal',
    qStep3Sub: 'Siyah dahil istediğiniz rengi seçin, hafız adını ve 15 dilde meal ekleyin',
    qStep4Title: 'Adım 4: Video Boyutu ve Dışa Aktarma',
    qStep4Sub: 'Tüm sosyal platformlar için 8 hazır en-boy oranı',
    exportFinalMp4: 'Son Videoyu İndir (MP4)',

    hStep1Title: 'Adım 1: Güvenilir Hadis Külliyatı',
    hStep1Sub: '17 muteber Sünni kitaptan 50.000’den fazla sahih hadis ve sesli geçiş',
    sourceBookLabel: 'Kaynak / Kitap',
    hSearchPlaceholder: 'Arapça kelime ara: الصبر، الصدق...',
    searchBtn: 'Ara',
    searchingBtn: 'Aranıyor...',
    randomBtn: 'Rastgele',
    hadithCountFound: 'Bulunan Hadis Sayısı:',
    hadithWord: 'Hadis',
    addAfterPrevHint: 'Önceki hadisten sonra eklemek için tıklayın',
    loadingHadithList: 'Hadis kitapları yükleniyor...',
    noHadithFound: 'Eşleşen hadis bulunamadı.',
    addAgain: 'Tekrar Ekle',
    addAfter: 'Ekle',
    prevPage: 'Önceki',
    nextPage: 'Sonraki',
    pageWord: 'Sayfa',
    ofWord: '/',
    hadithQueueTitle: 'Hadis Sırası',
    addHadithPrompt: 'Başlamak için yukarıdan hadis ekleyin.',
    separatorToggle: 'Hadisler Arası Sesli ve Görsel Ayırıcı',
    separatorPreview: 'Örnek Dinle',
    separatorDesc: 'Her hadisten önce altın geçiş kartı ve sesli anons ekler ("Şimdi İkinci Hadis").',
    sepStyleIntro: 'Şimdi 2. Hadis',
    sepStyleSimple: 'İkinci Hadis',
    sepStyleNumbered: 'Hadis No: 2',
    sepIncludeFirst: 'İlk hadisin başında da "Birinci Hadis" anonsunu ekle',
    hStep2Title: 'Adım 2: Ücretsiz Arapça Erkek Sesler (Edge TTS)',
    hStep2Sub: 'Akıcı tam hadis okuması sunan 8 Arapça erkek ses',
    chooseMaleNarrator: 'Erkek Seslendirmeni Seçin',
    preparingMaleVoice: 'Ses hazırlanıyor...',
    stopVoicePreview: 'Önizlemeyi Durdur',
    previewMaleVoice: 'Seçili Sesi Dinle',
    speechSpeedLabel: 'Okuma Hızı',
    speedSlow: 'Yavaş',
    speedMedium: 'Orta',
    speedFast: 'Hızlı',
    ambientLabel: 'İsteğe Bağlı Doğa Ambiyansı',
    ambientNone: 'Yok',
    ambientRain: 'Hafif Yağmur',
    ambientWind: 'Sakin Rüzgar',
    hTabBg: 'Arka Plan',
    hTabFont: 'Yazı & Renk',
    hTabSize: 'Boyut & MP4',
    exportHadithMp4: 'Hadis Videosunu İndir (MP4)',

    bgSearchPlaceholder: 'Ara: yağmur, şelale, deniz, gökyüzü, gece, orman...',
    bgTypeVideo: 'Hareketli Video',
    bgTypeAll: 'Tümü',
    bgTypeImage: 'Doğa Fotoğrafı',
    bgLoopTitle: 'Arka Plan Oynatma ve Döngü Modu (20 saate kadar)',
    bgLoopRotate: 'Sürekli Döngü (20 saate kadar)',
    bgLoopRotateDesc: 'Seçilen sahneler arasında kesintisiz ve sınırsız geçiş yapar',
    bgLoopFull: 'Tamdan Tama (Tekrarsız)',
    bgLoopFullDesc: 'Seçtiğiniz her videoyu başından sonuna kadar kesmeden ve tekrarlamadan sırayla oynatır',
    bgLoopExtend: 'Sahne Sayısına Göre Uzat',
    bgLoopExtendDesc: 'Seçilen klipleri tüm video süresine eşit dağıtır',
    bgLoopSingle: 'Tek Arka Planda Kal',
    bgLoopSingleDesc: 'Sonuna kadar sakin tek bir sahnede kalır',
    overlayDarknessLabel: 'Metin Netliği İçin Arka Plan Karartma',
    add20Random: '20 Rastgele Video Ekle',
    selectAllVisible: 'Görünür Olanları Seç',
    availableDirectly: 'Hazır kütüphane:',
    selectedForLoop: 'Seçili:',
    videoLabel: 'Video',
    photoLabel: 'Fotoğraf',
    secUnit: 'sn',

    quranFontLabel: 'Kur’an Yazı Tipi',
    hadithFontLabel: 'Hadis Yazı Tipi',
    fontSizeLabel: 'Yazı Boyutu',
    verseTextColorLabel: 'Ayet Metni Rengi',
    hadithTextColorLabel: 'Hadis Metni Rengi',
    metaColorQuranLabel: 'Sure, Ayet & Hafız Adı Rengi',
    metaColorHadithLabel: 'Kitap, Slayt & Ravi Rengi',
    translationColorLabel: 'Meal Metni Rengi',
    narratorGradeColorLabel: 'Sahabi & Sıhhat Rengi',
    customColor: 'Özel',
    textPosLabel: 'Ekrandaki Metin Konumu',
    posTop: 'Üst',
    posCenter: 'Orta',
    posBottom: 'Alt',
    toggleShadow: 'Okunabilirlik İçin Metin Gölgesi',
    toggleStroke: 'Dış Çerçeve Çizgisi (Stroke)',
    toggleCornerQuran: 'Köşede Sure & Ayet Numarasını Göster',
    toggleCornerHadith: 'Köşede Kitap & Slayt Numarasını Göster',
    toggleReciterQuran: 'Videoda Hafız Adını Göster',
    toggleReciterHadith: 'Videoda Seslendirmen Adını Göster',
    toggleTranslation: 'Arapça Ayetin Altında Meal Göster',
    translationLangLabel: 'Meal Dili (15 Dünya Dili)',

    preparingAudio: 'Ses hazırlanıyor...',
    videoBadge: 'Video',
    photoBadge: 'Fotoğraf',
    separatorBadge: 'Geçiş',
    exportModalTitle: 'Son Videoyu Dışa Aktar (MP4)',
    exportModalDesc: 'Video tarayıcınızda akıllı parçalı işleme ile yerel olarak oluşturulur.',
    exportQualityLabel: 'Çözünürlük',
    q1080: '1080p Full HD',
    q720: '720p Hızlı',
    cancelBtn: 'İptal',
    startProcessingMp4: 'MP4 İşlemeyi Başlat',
    stopCancelExport: 'Durdur ve İptal Et',
    percentLabel: 'İlerleme:',
    chunksLabel: 'Parça:',
    etaLabel: 'Kalan:',
    closeBtn: 'Kapat',
    downloadFinalMp4: 'MP4 Videoyu İndir',
    retryBtn: 'Tekrar Dene',
    exportCancelledMsg: 'Dışa aktarma iptal edildi',
    savedDrawerTitle: 'Yerel Kayıtlı Videolarım',
    noSavedVideos: 'Henüz kayıtlı video yok.',
    noSavedVideosHint: 'Dışa aktarılan tüm videolar burada otomatik görünür.',
    downloadShort: 'İndir',
    savedLocallyNote: 'Videolar tarayıcınızda yerel olarak saklanır.',
    exportCloudDesc:
      'Video, ücretsiz GitHub Actions sunucularında arka planda oluşturulur; site telefonunuzda hızlı kalır ve dışa aktarma biter bitmez doğrudan indirme düğmesi görünür.',
    exportCloudBadge: 'Bulut arka plan dışa aktarma — GitHub Actions',
    exportCloudFilesNote:
      'Dosyalar doğrudan indirme için bulut sunucusunda hazır ve 24 saat sonra otomatik silinir — her dosyayı aşağıdaki listeden indirin.',
  }),
  ur: mergeEn({
    isArabic: false,
    appName: 'اسلامی ویڈیو میکر',
    quranStudio: 'قرآن اسٹوڈیو',
    hadithStudio: 'حدیث اسٹوڈیو',
    savedLibrary: 'میری ویڈیوز',
    exportMp4: 'MP4 برآمد',
    exporting: 'برآمد جاری...',
    livePreview: 'براہ راست پیش منظر',
    dimensions: 'سائز',
    duration: 'دورانیہ',
    playPreview: 'پلے کریں',
    pausePreview: 'وقفہ',
    prevStep: 'پچھلا',
    nextStep: 'اگلا مرحلہ',
    startExport: 'برآمد شروع',
    stepOf: 'مرحلہ',
    step1Quran: 'آیات و قاری',
    step2Bg: 'پس منظر',
    step3Text: 'خط و رنگ',
    step4Size: 'سائز و برآمد',
    step1Hadith: 'حدیث لائبریری',
    step2Voice: 'مردانہ آواز',
    step3HadithStyle: 'اسٹائل و سائز',
    qStep1Title: 'مرحلہ 1: آیات اور قاری منتخب کریں',
    modeSingle: 'مخصوص سورہ',
    modeCustom: 'ترتیب وار فہرست',
    modeMulti: 'مسلسل سورتیں',
    modeFullMushaf: 'مکمل قرآن',
    selectSurah: 'سورہ منتخب کریں',
    fromAyah: 'آیت نمبر سے',
    toAyah: 'آیت نمبر تک',
    fullSurahBtn: 'مکمل سورہ',
    previewVoice: 'آواز سنیں',
    stopPreview: 'بند کریں',
    repeatByCount: 'تعداد کے مطابق تکرار',
    repeatByDuration: 'منٹ اور گھنٹوں کے مطابق',
    separatorToggle: 'احادیث کے درمیان صوتی و بصری فاصل',
    exportFinalMp4: 'حتمی ویڈیو برآمد کریں (MP4)',
  }),
  es: mergeEn({
    appName: 'Creador de Videos Islámicos',
    quranStudio: 'Estudio del Corán',
    hadithStudio: 'Estudio de Hadices',
    savedLibrary: 'Mis Videos',
    exportMp4: 'Exportar MP4',
    exporting: 'Exportando...',
    livePreview: 'Vista Previa en Vivo',
    dimensions: 'Tamaño',
    duration: 'Duración',
    playPreview: 'Reproducir',
    pausePreview: 'Pausa',
    prevStep: 'Anterior',
    nextStep: 'Siguiente',
    startExport: 'Exportar',
    stepOf: 'Paso',
    step1Quran: 'Aleyas y Recitador',
    step2Bg: 'Fondos',
    step3Text: 'Texto y Color',
    step4Size: 'Tamaño y Exportar',
    step1Hadith: 'Biblioteca Hadiz',
    step2Voice: 'Voz Masculina',
    step3HadithStyle: 'Estilo y Tamaño',
    qStep1Title: 'Paso 1: Elegir Aleyas y Recitador',
    modeSingle: 'Sura Única',
    modeCustom: 'Lista Ordenada',
    modeMulti: 'Suras Seguidas',
    modeFullMushaf: 'Corán Completo',
    selectSurah: 'Elegir Sura',
    previewVoice: 'Probar Voz',
    repeatByCount: 'Repetir por Veces',
    repeatByDuration: 'Repetir por Duración',
    bgLoopFull: 'Completo a Completo (Sin Repetir)',
    separatorToggle: 'Separador Visual y de Voz entre Hadices',
    exportFinalMp4: 'Exportar Video Final (MP4)',
  }),
  fr: mergeEn({
    appName: 'Créateur de Vidéos Islamiques',
    quranStudio: 'Studio Coran',
    hadithStudio: 'Studio Hadiths',
    savedLibrary: 'Mes Vidéos',
    exportMp4: 'Exporter MP4',
    exporting: 'Export...',
    livePreview: 'Aperçu en Direct',
    dimensions: 'Format',
    duration: 'Durée',
    playPreview: 'Lire',
    pausePreview: 'Pause',
    prevStep: 'Précédent',
    nextStep: 'Suivant',
    startExport: 'Exporter',
    stepOf: 'Étape',
    step1Quran: 'Versets & Récitateur',
    step2Bg: 'Arrière-plans',
    step3Text: 'Texte & Couleur',
    step4Size: 'Format & Export',
    step1Hadith: 'Hadiths',
    step2Voice: 'Voix Masculine',
    step3HadithStyle: 'Style & Format',
    qStep1Title: 'Étape 1 : Choisir les Versets & Récitateur',
    modeSingle: 'Sourate Unique',
    modeCustom: 'Liste Ordonnée',
    modeMulti: 'Sourates Suivies',
    modeFullMushaf: 'Coran Complet',
    selectSurah: 'Choisir Sourate',
    previewVoice: 'Écouter',
    repeatByCount: 'Répéter par Nombre',
    repeatByDuration: 'Répéter par Durée',
    bgLoopFull: 'Complet sans Répétition',
    separatorToggle: 'Séparateur Vocal & Visuel entre Hadiths',
    exportFinalMp4: 'Exporter la Vidéo Finale (MP4)',
  }),
  id: mergeEn({
    appName: 'Pembuat Video Islami',
    quranStudio: 'Studio Al-Qur’an',
    hadithStudio: 'Studio Hadits',
    savedLibrary: 'Video Saya',
    exportMp4: 'Ekspor MP4',
    exporting: 'Mengekspor...',
    livePreview: 'Pratinjau Langsung',
    dimensions: 'Ukuran',
    duration: 'Durasi',
    playPreview: 'Putar',
    pausePreview: 'Jeda',
    prevStep: 'Sebelumnya',
    nextStep: 'Berikutnya',
    startExport: 'Mulai Ekspor',
    stepOf: 'Langkah',
    step1Quran: 'Ayat & Qari',
    step2Bg: 'Latar',
    step3Text: 'Teks & Warna',
    step4Size: 'Ukuran & Ekspor',
    step1Hadith: 'Daftar Hadits',
    step2Voice: 'Suara Pria',
    step3HadithStyle: 'Gaya & Ukuran',
    qStep1Title: 'Langkah 1: Pilih Ayat & Qari',
    modeSingle: 'Satu Surah',
    modeCustom: 'Daftar Urutan',
    modeMulti: 'Surah Berurutan',
    modeFullMushaf: 'Mushaf Lengkap',
    selectSurah: 'Pilih Surah',
    previewVoice: 'Coba Suara',
    bgLoopFull: 'Penuh Tanpa Ulang',
    separatorToggle: 'Pemisah Suara & Layar Antar Hadits',
    exportFinalMp4: 'Ekspor Video Akhir (MP4)',
  }),
  de: mergeEn({
    appName: 'Islamischer Video-Ersteller',
    quranStudio: 'Koran-Studio',
    hadithStudio: 'Hadith-Studio',
    savedLibrary: 'Meine Videos',
    exportMp4: 'MP4 Export',
    exporting: 'Exportiere...',
    livePreview: 'Live-Vorschau',
    dimensions: 'Format',
    duration: 'Dauer',
    playPreview: 'Abspielen',
    pausePreview: 'Pause',
    prevStep: 'Zurück',
    nextStep: 'Weiter',
    startExport: 'Exportieren',
    stepOf: 'Schritt',
    step1Quran: 'Verse & Rezitator',
    step2Bg: 'Hintergründe',
    step3Text: 'Text & Farbe',
    step4Size: 'Format & Export',
    step1Hadith: 'Hadithe',
    step2Voice: 'Männerstimme',
    step3HadithStyle: 'Stil & Format',
  }),
  ru: mergeEn({
    appName: 'Исламский Видеоредактор',
    quranStudio: 'Студия Корана',
    hadithStudio: 'Студия Хадисов',
    savedLibrary: 'Мои видео',
    exportMp4: 'Экспорт MP4',
    exporting: 'Экспорт...',
    livePreview: 'Предпросмотр',
    dimensions: 'Размер',
    duration: 'Длительность',
    playPreview: 'Играть',
    pausePreview: 'Пауза',
    prevStep: 'Назад',
    nextStep: 'Далее',
    startExport: 'Экспорт',
    stepOf: 'Шаг',
    step1Quran: 'Аяты и чтец',
    step2Bg: 'Фоны',
    step3Text: 'Текст и цвет',
    step4Size: 'Размер и MP4',
    step1Hadith: 'Хадисы',
    step2Voice: 'Мужской голос',
    step3HadithStyle: 'Стиль и размер',
  }),
  bn: mergeEn({
    appName: 'ইসলামিক ভিডিও মেকার',
    quranStudio: 'কুরআন স্টুডিও',
    hadithStudio: 'হাদিস স্টুডিও',
    savedLibrary: 'আমার ভিডিও',
    exportMp4: 'MP4 এক্সপোর্ট',
    exporting: 'এক্সপোর্ট...',
    livePreview: 'লাইভ প্রিভিউ',
    dimensions: 'আকার',
    duration: 'সময়',
    playPreview: 'চালান',
    pausePreview: 'বিরতি',
    prevStep: 'পূর্ববর্তী',
    nextStep: 'পরবর্তী',
    startExport: 'শুরু করুন',
    stepOf: 'ধাপ',
    step1Quran: 'আয়াত ও কারী',
    step2Bg: 'পটভূমি',
    step3Text: 'লেখা ও রঙ',
    step4Size: 'আকার ও MP4',
    step1Hadith: 'হাদিস',
    step2Voice: 'পুরুষ কণ্ঠ',
    step3HadithStyle: 'স্টাইল ও আকার',
  }),
  fa: mergeEn({
    appName: 'سازنده ویدیو اسلامی',
    quranStudio: 'استودیو قرآن',
    hadithStudio: 'استودیو حدیث',
    savedLibrary: 'ویدیوهای من',
    exportMp4: 'خروجی MP4',
    exporting: 'در حال خروجی...',
    livePreview: 'پیشنمایش زنده',
    dimensions: 'ابعاد',
    duration: 'مدت',
    playPreview: 'پخش',
    pausePreview: 'توقف',
    prevStep: 'قبلی',
    nextStep: 'بعدی',
    startExport: 'شروع خروجی',
    stepOf: 'مرحله',
    step1Quran: 'آیات و قاری',
    step2Bg: 'پس‌زمینه',
    step3Text: 'متن و رنگ',
    step4Size: 'اندازه و خروجی',
    step1Hadith: 'احادیث',
    step2Voice: 'صدای مرد',
    step3HadithStyle: 'قالب و اندازه',
  }),
  zh: mergeEn({
    appName: '伊斯兰视频制作',
    quranStudio: '古兰经工作室',
    hadithStudio: '圣训工作室',
    savedLibrary: '我的视频',
    exportMp4: '导出 MP4',
    exporting: '导出中...',
    livePreview: '实时预览',
    dimensions: '尺寸',
    duration: '时长',
    playPreview: '播放预览',
    pausePreview: '暂停',
    prevStep: '上一步',
    nextStep: '下一步',
    startExport: '开始导出',
    stepOf: '步骤',
    step1Quran: '经文与诵读者',
    step2Bg: '背景',
    step3Text: '文字与颜色',
    step4Size: '尺寸与导出',
    step1Hadith: '圣训库',
    step2Voice: '男声朗读',
    step3HadithStyle: '样式与尺寸',
  }),
  ms: mergeEn({
    appName: 'Pembuat Video Islamik',
    quranStudio: 'Studio Al-Quran',
    hadithStudio: 'Studio Hadis',
    savedLibrary: 'Video Saya',
    exportMp4: 'Eksport MP4',
    exporting: 'Mengeksport...',
    livePreview: 'Pratonton Langsung',
    dimensions: 'Saiz',
    duration: 'Tempoh',
    playPreview: 'Main',
    pausePreview: 'Jeda',
    prevStep: 'Sebelum',
    nextStep: 'Seterusnya',
    startExport: 'Eksport',
    stepOf: 'Langkah',
    step1Quran: 'Ayat & Qari',
    step2Bg: 'Latar',
    step3Text: 'Teks & Warna',
    step4Size: 'Saiz & MP4',
    step1Hadith: 'Hadis',
    step2Voice: 'Suara Lelaki',
    step3HadithStyle: 'Gaya & Saiz',
  }),
  hi: mergeEn({
    appName: 'इस्लामी वीडियो मेकर',
    quranStudio: 'क़ुरआन स्टूडियो',
    hadithStudio: 'हदीस स्टूडियो',
    savedLibrary: 'मेरे वीडियो',
    exportMp4: 'MP4 निर्यात',
    exporting: 'निर्यात...',
    livePreview: 'लाइव पूर्वावलोकन',
    dimensions: 'आकार',
    duration: 'अवधि',
    playPreview: 'चलाएं',
    pausePreview: 'रोकें',
    prevStep: 'पिछला',
    nextStep: 'अगला',
    startExport: 'शुरू करें',
    stepOf: 'चरण',
    step1Quran: 'आयत व क़ारी',
    step2Bg: 'बैकग्राउंड',
    step3Text: 'टेक्स्ट व रंग',
    step4Size: 'आकार व MP4',
    step1Hadith: 'हदीस',
    step2Voice: 'पुरुष आवाज़',
    step3HadithStyle: 'शैली व आकार',
  }),
  pt: mergeEn({
    appName: 'Criador de Vídeos Islâmicos',
    quranStudio: 'Estúdio Alcorão',
    hadithStudio: 'Estúdio Hadith',
    savedLibrary: 'Meus Vídeos',
    exportMp4: 'Exportar MP4',
    exporting: 'Exportando...',
    livePreview: 'Prévia ao Vivo',
    dimensions: 'Tamanho',
    duration: 'Duração',
    playPreview: 'Reproduzir',
    pausePreview: 'Pausar',
    prevStep: 'Anterior',
    nextStep: 'Próximo',
    startExport: 'Exportar',
    stepOf: 'Passo',
    step1Quran: 'Versos e Recitador',
    step2Bg: 'Fundos',
    step3Text: 'Texto e Cor',
    step4Size: 'Tamanho e MP4',
    step1Hadith: 'Hadiths',
    step2Voice: 'Voz Masculina',
    step3HadithStyle: 'Estilo e Tamanho',
  }),
  it: mergeEn({
    appName: 'Creatore di Video Islamici',
    quranStudio: 'Studio Corano',
    hadithStudio: 'Studio Hadith',
    savedLibrary: 'I Miei Video',
    exportMp4: 'Esporta MP4',
    exporting: 'Esporto...',
    livePreview: 'Anteprima Live',
    dimensions: 'Formato',
    duration: 'Durata',
    playPreview: 'Riproduci',
    pausePreview: 'Pausa',
    prevStep: 'Indietro',
    nextStep: 'Avanti',
    startExport: 'Esporta',
    stepOf: 'Passo',
    step1Quran: 'Versetti e Recitatore',
    step2Bg: 'Sfondi',
    step3Text: 'Testo e Colore',
    step4Size: 'Formato e MP4',
    step1Hadith: 'Hadith',
    step2Voice: 'Voce Maschile',
    step3HadithStyle: 'Stile e Formato',
  }),
};

export function getUiStrings(lang: UiLangCode): UiStrings {
  return TRANSLATIONS[lang] || DEFAULT_AR;
}
