import type { StudioMode, StudioOverlayPosition, StudioOverlaySetting } from '../types/studio';

export type StudioOverlayKind =
  | 'audio'
  | 'sheikh'
  | 'surah'
  | 'recitation'
  | 'channel'
  | 'subscribe'
  | 'watermark'
  | 'progress'
  | 'frame'
  | 'effect'
  | 'intro'
  | 'counter'
  | 'dhikr'
  | 'source'
  | 'juz'
  | 'sajdah'
  | 'grade'
  | 'dua'
  | 'highlight'
  | 'tasbih'
  | 'lantern'
  | 'crescent'
  | 'geometry'
  | 'floral'
  | 'arabesque'
  | 'gradient'
  | 'lower-third'
  | 'verse-seal';

export interface StudioOverlayDefinition {
  id: string;
  title: string;
  description: string;
  category: string;
  kind: StudioOverlayKind;
  variant?: number;
  defaultPosition: StudioOverlayPosition;
  defaultText?: string;
  textEditable?: boolean;
  imageUpload?: boolean;
  platformPicker?: boolean;
  modes?: StudioMode[];
}

const definition = (
  id: string,
  title: string,
  description: string,
  category: string,
  kind: StudioOverlayKind,
  defaultPosition: StudioOverlayPosition = 'bottom',
  options: Partial<Pick<StudioOverlayDefinition, 'variant' | 'defaultText' | 'textEditable' | 'imageUpload' | 'platformPicker' | 'modes'>> = {}
): StudioOverlayDefinition => ({
  id,
  title,
  description,
  category,
  kind,
  defaultPosition,
  ...options,
});

export const STUDIO_OVERLAYS: StudioOverlayDefinition[] = [
  definition('waveform-bar', 'شريط الموجات الصوتية', 'موجة متحركة هادئة مع إيقاع المقطع.', 'صوت', 'audio', 'bottom', { variant: 0 }),
  definition('spectrum-bars', 'أعمدة الطيف المتدرجة', 'أعمدة ناعمة متدرجة اللون أسفل الفيديو.', 'صوت', 'audio', 'bottom', { variant: 1 }),
  definition('smooth-audio-line', 'خط صوتي انسيابي', 'خط موجي أنيق بعرض الشاشة.', 'صوت', 'audio', 'bottom', { variant: 2 }),
  definition('mirrored-audio-bars', 'أشرطة صوتية متناظرة', 'أشرطة متقابلة بتوازن بصري.', 'صوت', 'audio', 'bottom', { variant: 3 }),
  definition('glowing-audio-strip', 'شريط الإضاءة النبضي', 'وهج سفلي يتنفس مع زمن التلاوة.', 'صوت', 'audio', 'bottom', { variant: 4 }),
  definition('sheikh-card', 'بطاقة صورة الشيخ', 'صورة اختيارية مع اسم القارئ أو الشيخ.', 'معلومات', 'sheikh', 'bottom-left', { textEditable: true, imageUpload: true }),
  definition('surah-glass', 'شارة السورة · زجاجية', 'زجاج شفاف لاسم السورة ورقم الآية.', 'معلومات', 'surah', 'top', { variant: 0, modes: ['quran'] }),
  definition('surah-ottoman', 'شارة السورة · عثمانية', 'إطار ذهبي مستوحى من الزخرفة العثمانية.', 'معلومات', 'surah', 'top', { variant: 1, modes: ['quran'] }),
  definition('surah-modern', 'شارة السورة · عصرية', 'بطاقة داكنة مختصرة وأنيقة.', 'معلومات', 'surah', 'top', { variant: 2, modes: ['quran'] }),
  definition('surah-ribbon', 'شارة السورة · شريط علوي', 'شريط علوي أنيق لمعلومات الآية.', 'معلومات', 'surah', 'top', { variant: 3, modes: ['quran'] }),
  definition('recitation-info', 'بطاقة معلومات التلاوة', 'صورة الشيخ واسم السورة والجزء والحزب.', 'معلومات', 'recitation', 'top-left', { imageUpload: true, modes: ['quran'] }),
  definition('channel-name', 'اسم القناة أو الحساب', 'اسم مخصص مع أيقونة منصة اختيارية.', 'نشر وقناة', 'channel', 'top-right', { defaultText: '@اسم_حسابك', textEditable: true, platformPicker: true }),
  definition('subscribe-card', 'اشترك أو تابعنا', 'دعوة لطيفة لمتابعة القناة.', 'نشر وقناة', 'subscribe', 'bottom', { defaultText: 'اشترك في القناة · تابعنا للمزيد' }),
  definition('corner-watermark', 'علامة مائية شفافة', 'اسم أو علامة في زاوية بعيدة عن النص.', 'نشر وقناة', 'watermark', 'bottom-right', { defaultText: 'اسم القناة', textEditable: true }),
  definition('surah-progress', 'شريط تقدم السورة أو الحديث', 'مؤشر تقدم لزمن المقطع الحالي.', 'تقدم وإطارات', 'progress', 'bottom'),
  definition('double-gold-frame', 'إطار ذهبي مزدوج', 'خطّان ذهبيان رفيعان حول المشهد.', 'تقدم وإطارات', 'frame', 'center', { variant: 0 }),
  definition('andalusi-corners', 'زوايا أندلسية', 'زخرفة هندسية في زوايا الشاشة.', 'تقدم وإطارات', 'frame', 'center', { variant: 1 }),
  definition('cinematic-frame', 'إطار سينمائي', 'حواف سينمائية راقية غير مشتتة.', 'تقدم وإطارات', 'frame', 'center', { variant: 2 }),
  definition('soft-neon-frame', 'إطار نيون ناعم', 'توهج هادئ يحدد أطراف الصورة.', 'تقدم وإطارات', 'frame', 'center', { variant: 3 }),
  definition('gold-dust', 'ذرات غبار ذهبية', 'ذرات قليلة متطايرة بإضاءة دافئة.', 'تقدم وإطارات', 'effect', 'center', { variant: 0 }),
  definition('soft-light-rays', 'أشعة نور علوية', 'أشعة خافتة تنساب من أعلى المشهد.', 'تقدم وإطارات', 'effect', 'center', { variant: 1 }),
  definition('night-stars', 'نجوم ليلية متلألئة', 'نقاط ضوء هادئة في الخلفية.', 'تقدم وإطارات', 'effect', 'center', { variant: 2 }),
  definition('text-halo', 'توهج خلف النص', 'هالة ضوئية ناعمة في مركز القراءة.', 'تقدم وإطارات', 'effect', 'center', { variant: 3 }),
  definition('prayer-intro', 'بطاقة افتتاحية قرآنية', 'افتتاحية موجزة بعبارة بسم الله.', 'قرآن وحديث', 'intro', 'top', { modes: ['quran'] }),
  definition('remaining-ayah-counter', 'عداد الآيات المتبقية', 'يعرض رقم الآية من إجمالي آيات السورة.', 'قرآن وحديث', 'counter', 'top-right', { modes: ['quran'] }),
  definition('dhikr-card', 'بطاقة ذكر', 'مساحة أنيقة لذكر قصير قابل للتعديل.', 'قرآن وحديث', 'dhikr', 'bottom', { defaultText: 'سُبْحَانَ اللهِ وَبِحَمْدِهِ' }),
  definition('hadith-source-card', 'مصدر الحديث', 'اسم الكتاب ورقم الحديث بخط واضح.', 'قرآن وحديث', 'source', 'top-left', { modes: ['hadith'] }),
  definition('juz-hizb-badge', 'شارة الجزء والحزب', 'معلومة الجزء والحزب بأسلوب مختصر.', 'قرآن وحديث', 'juz', 'top-left', { modes: ['quran'] }),
  definition('sajdah-marker', 'علامة آية السجدة', 'تنبيه زخرفي لطيف عند آية السجدة.', 'قرآن وحديث', 'sajdah', 'top', { modes: ['quran'] }),
  definition('hadith-grade-badge', 'شارة درجة الحديث', 'شارة لدرجة الحديث ومصدره.', 'قرآن وحديث', 'grade', 'top-right', { modes: ['hadith'] }),
  definition('dua-panel', 'لوحة دعاء', 'لوحة دعائية شفافة قابلة للتخصيص.', 'قرآن وحديث', 'dua', 'bottom', { defaultText: 'اللهم اجعل القرآن ربيع قلوبنا' }),
  definition('verse-highlight', 'إضاءة موضع الآية', 'وميض رقيق حول موضع نص الآية.', 'قرآن وحديث', 'highlight', 'center'),
  definition('tasbih-counter', 'عداد التسبيح', 'عداد ثابت قابل للقراءة دون تشتيت.', 'قرآن وحديث', 'tasbih', 'top-right'),
  definition('ramadan-lantern', 'وهج الفانوس', 'وهج رمضاني ناعم على طرف الشاشة.', 'زخارف', 'lantern', 'top-right'),
  definition('crescent-accent', 'هلال زخرفي', 'هلال ذهبي صغير في زاوية الصورة.', 'زخارف', 'crescent', 'top-left'),
  definition('geometric-pattern', 'نسيج هندسي إسلامي', 'نمط هندسي خافت على الحواف.', 'زخارف', 'geometry', 'center'),
  definition('floral-corners', 'زخارف نباتية للأركان', 'لمسات نباتية متناظرة في الزوايا.', 'زخارف', 'floral', 'center'),
  definition('arabesque-band', 'شريط أرابيسك', 'شريط زخرفي رفيع أعلى أو أسفل الشاشة.', 'زخارف', 'arabesque', 'bottom'),
  definition('soft-gradient-wash', 'غلالة لونية شفافة', 'تدرج ناعم يدعم وضوح النص.', 'زخارف', 'gradient', 'bottom'),
  definition('reciter-lower-third', 'شريط اسم القارئ', 'شريط سفلي لاسم القارئ أو الراوي.', 'معلومات', 'lower-third', 'bottom-left'),
  definition('verse-number-seal', 'ختم رقم الآية', 'رقم الآية داخل ختم زخرفي بسيط.', 'قرآن وحديث', 'verse-seal', 'bottom', { modes: ['quran'] }),
];

export function getStudioOverlaysForMode(mode: StudioMode): StudioOverlayDefinition[] {
  return STUDIO_OVERLAYS.filter((overlay) => !overlay.modes || overlay.modes.includes(mode));
}

export function overlaySuppressesLegacyMetadata(id: string, mode: StudioMode): boolean {
  const item = STUDIO_OVERLAYS.find((overlay) => overlay.id === id);
  if (!item || (item.modes && !item.modes.includes(mode))) return false;
  return id.startsWith('surah-') || [
    'sheikh-card',
    'recitation-info',
    'reciter-lower-third',
    'hadith-source-card',
    'hadith-grade-badge',
  ].includes(id);
}

export const OVERLAY_COLOR_PRESETS = ['#E7C873', '#66D1B0', '#F4F1EA', '#80B9FF', '#DFA8FF', '#F28B82'];
export const OVERLAY_POSITIONS: Array<{ id: StudioOverlayPosition; label: string }> = [
  { id: 'top', label: 'أعلى' },
  { id: 'bottom', label: 'أسفل' },
  { id: 'top-left', label: 'أعلى يسار' },
  { id: 'top-right', label: 'أعلى يمين' },
  { id: 'bottom-left', label: 'أسفل يسار' },
  { id: 'bottom-right', label: 'أسفل يمين' },
];

export function createDefaultStudioOverlaySetting(id: string): StudioOverlaySetting {
  const item = STUDIO_OVERLAYS.find((overlay) => overlay.id === id);
  if (!item) throw new Error(`Unknown studio overlay: ${id}`);
  return {
    id,
    color: '#E7C873',
    position: item.defaultPosition,
    size: 100,
    opacity: 88,
    ...(item.defaultText ? { text: item.defaultText } : {}),
    ...(item.platformPicker ? { platform: 'youtube' as const } : {}),
  };
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const roundedRect = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
};

function getPoint(position: StudioOverlayPosition, width: number, height: number, margin: number) {
  const x = position.endsWith('left') ? margin : position.endsWith('right') ? width - margin : width / 2;
  const y = position.startsWith('top') ? margin : position.startsWith('bottom') ? height - margin : height / 2;
  const align: 'left' | 'right' | 'center' = x < width * 0.35 ? 'left' : x > width * 0.65 ? 'right' : 'center';
  return { x, y, align };
}

function makeBrowserImage(data: string): HTMLImageElement | null {
  if (typeof Image === 'undefined') return null;
  let image = browserImageCache.get(data);
  if (!image) {
    image = new Image();
    image.src = data;
    browserImageCache.set(data, image);
  }
  return image.complete && image.naturalWidth > 0 ? image : null;
}

const browserImageCache = new Map<string, HTMLImageElement>();

function drawSheikhAvatar(
  ctx: CanvasRenderingContext2D,
  image: CanvasImageSource | null,
  x: number,
  y: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  if (image) {
    const source = image as CanvasImageSource & {
      naturalWidth?: number;
      naturalHeight?: number;
      videoWidth?: number;
      videoHeight?: number;
      width?: number;
      height?: number;
    };
    const sourceWidth = source.naturalWidth || source.videoWidth || source.width || size;
    const sourceHeight = source.naturalHeight || source.videoHeight || source.height || size;
    const cropSize = Math.min(sourceWidth, sourceHeight);
    const sx = (sourceWidth - cropSize) / 2;
    const sy = (sourceHeight - cropSize) / 2;
    ctx.drawImage(image, sx, sy, cropSize, cropSize, x, y, size, size);
  } else {
    const background = ctx.createLinearGradient(x, y, x + size, y + size);
    background.addColorStop(0, '#1C5B47');
    background.addColorStop(1, '#0B2119');
    ctx.fillStyle = background;
    ctx.fillRect(x, y, size, size);
    ctx.strokeStyle = color;
    ctx.lineWidth = size * 0.025;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.43, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#E9D6AE';
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size * 0.37, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#D3C19A';
    ctx.beginPath();
    ctx.moveTo(x + size * 0.24, y + size * 0.88);
    ctx.bezierCurveTo(x + size * 0.27, y + size * 0.64, x + size * 0.73, y + size * 0.64, x + size * 0.76, y + size * 0.88);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawAudioOverlay(
  ctx: CanvasRenderingContext2D,
  id: string,
  color: string,
  width: number,
  height: number,
  timeSec: number,
  size: number,
  lane: number
) {
  const baseY = height * (0.9 - lane * 0.095);
  const span = width * 0.78 * size;
  const left = (width - span) / 2;
  const count = 50;
  ctx.save();
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = width * 0.012;
  if (id === 'smooth-audio-line') {
    ctx.lineWidth = Math.max(2, height * 0.003);
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const x = left + (i / 120) * span;
      const envelope = Math.sin((i / 120) * Math.PI) ** 0.55;
      const wave = Math.sin(i * 0.23 + timeSec * 4) * 0.55 + Math.sin(i * 0.51 - timeSec * 2.5) * 0.3;
      const y = baseY - wave * height * 0.045 * envelope;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.strokeStyle = color;
    ctx.stroke();
  } else if (id === 'glowing-audio-strip') {
    const pulse = 0.45 + 0.35 * (0.5 + 0.5 * Math.sin(timeSec * 3.2));
    const grad = ctx.createLinearGradient(left, baseY, left + span, baseY);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.2, color);
    grad.addColorStop(0.8, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.globalAlpha *= pulse;
    ctx.fillStyle = grad;
    ctx.fillRect(left, baseY, span, Math.max(3, height * 0.007));
  } else {
    const barW = span / (count * 1.7);
    const baseAlpha = ctx.globalAlpha;
    for (let i = 0; i < count; i++) {
      const envelope = 0.18 + 0.82 * Math.abs(Math.sin((i / (count - 1)) * Math.PI));
      const wave = 0.22 + 0.78 * Math.abs(
        Math.sin(timeSec * (3.1 + (i % 5) * 0.16) + i * 0.61) *
        Math.cos(timeSec * 1.6 + i * 0.2)
      );
      const barH = height * (id === 'mirrored-audio-bars' ? 0.044 : 0.078) * envelope * wave * size;
      const x = left + i * (span / count);
      ctx.globalAlpha = baseAlpha * (0.5 + 0.5 * envelope);
      ctx.fillStyle = id === 'spectrum-bars'
        ? `hsl(${Math.round(35 + (i / count) * 115)} 62% 64%)`
        : color;
      roundedRect(ctx, x, baseY - barH / 2, barW, id === 'mirrored-audio-bars' ? barH * 2 : barH, barW / 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPlatform(ctx: CanvasRenderingContext2D, platform: StudioOverlaySetting['platform'], x: number, y: number, size: number) {
  if (!platform || platform === 'none') return;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (platform === 'youtube') {
    ctx.fillStyle = '#E62117';
    roundedRect(ctx, x - size * 0.7, y - size * 0.46, size * 1.4, size * 0.92, size * 0.22);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(x - size * 0.16, y - size * 0.25);
    ctx.lineTo(x + size * 0.29, y);
    ctx.lineTo(x - size * 0.16, y + size * 0.25);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = platform === 'telegram' ? '#36AEE2' : platform === 'tiktok' ? '#101010' : '#C13584';
    ctx.beginPath();
    ctx.arc(x, y, size * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = `700 ${size}px sans-serif`;
    ctx.fillText(platform === 'tiktok' ? '♪' : platform === 'instagram' ? '◎' : '➤', x, y);
  }
  ctx.restore();
}

function drawFrame(ctx: CanvasRenderingContext2D, variant: number, color: string, width: number, height: number, size: number) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1, Math.min(width, height) * 0.002 * size);
  if (variant === 0) {
    ctx.strokeRect(width * 0.025, height * 0.035, width * 0.95, height * 0.93);
    ctx.strokeRect(width * 0.037, height * 0.05, width * 0.926, height * 0.9);
  } else if (variant === 1) {
    const len = Math.min(width, height) * 0.12 * size;
    for (const [x, y, sx, sy] of [[0.035, 0.045, 1, 1], [0.965, 0.045, -1, 1], [0.035, 0.955, 1, -1], [0.965, 0.955, -1, -1]]) {
      ctx.beginPath();
      ctx.moveTo(width * x, height * y + sy * len);
      ctx.lineTo(width * x, height * y);
      ctx.lineTo(width * x + sx * len, height * y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(width * x, height * y, len * 0.28, Math.PI / 2, Math.PI, sx < 0);
      ctx.stroke();
    }
  } else if (variant === 2) {
    ctx.fillStyle = color;
    ctx.globalAlpha *= 0.35;
    ctx.fillRect(0, 0, width, height * 0.07);
    ctx.fillRect(0, height * 0.93, width, height * 0.07);
    ctx.globalAlpha *= 2;
    ctx.strokeRect(width * 0.025, height * 0.07, width * 0.95, height * 0.86);
  } else {
    ctx.shadowColor = color;
    ctx.shadowBlur = width * 0.02;
    ctx.lineWidth = Math.max(2, Math.min(width, height) * 0.003 * size);
    ctx.strokeRect(width * 0.025, height * 0.03, width * 0.95, height * 0.94);
  }
  ctx.restore();
}

function drawInfoCard(
  ctx: CanvasRenderingContext2D,
  item: StudioOverlayDefinition,
  setting: StudioOverlaySetting,
  input: { width: number; height: number; mode: 'quran' | 'hadith'; verse: { surahName: string; numberInSurah: number; surahNumber: number; juz?: number; hizb?: number; numberOfAyahs?: number } | null; hadithSlide: { bookName: string; slideIndex: number; totalSlidesForHadith: number; narrator: string; grade: string; kind?: string } | null; reciterName?: string; overlayImages?: Record<string, CanvasImageSource>; offsetY?: number }
) {
  const { width, height, mode, verse, hadithSlide } = input;
  const scale = clamp(setting.size / 100, 0.55, 1.6);
  const margin = Math.min(width, height) * 0.055;
  const point = getPoint(setting.position, width, height, margin);
  point.y += input.offsetY || 0;
  const fs = Math.max(12, Math.min(width, height) * 0.028 * scale);
  const surahTitle = mode === 'quran' && verse ? `${verse.surahName} · الآية ${verse.numberInSurah}` : hadithSlide?.bookName || 'حديث نبوي شريف';
  const anchorTop = point.y < height / 2;
  const cardTop = (cardHeight: number) => anchorTop ? point.y : point.y - cardHeight;
  ctx.save();
  ctx.textBaseline = 'middle';
  ctx.direction = 'rtl';
  ctx.textAlign = point.align;
  ctx.font = `600 ${fs}px "Cairo", sans-serif`;
  const x = point.x;

  if (item.kind === 'sheikh') {
    const cardW = Math.min(width * 0.42, fs * 9);
    const cardH = fs * 2.25;
    const cardX = point.align === 'left' ? x : point.align === 'right' ? x - cardW : x - cardW / 2;
    const cardY = cardTop(cardH);
    ctx.fillStyle = 'rgba(9, 23, 17, 0.78)';
    roundedRect(ctx, cardX, cardY, cardW, cardH, fs * 0.4);
    ctx.fill();
    const image = input.overlayImages?.[item.id] || (setting.imageData ? makeBrowserImage(setting.imageData) : null);
    const imageSize = cardH * 0.76;
    const imageX = cardX + fs * 0.32;
    const imageY = cardY + (cardH - imageSize) / 2;
    drawSheikhAvatar(ctx, image, imageX, imageY, imageSize, setting.color);
    ctx.textAlign = 'right';
    ctx.fillStyle = '#F4F1EA';
    ctx.font = `600 ${fs * 0.72}px "Cairo", sans-serif`;
    ctx.fillText(setting.text || input.reciterName || 'القارئ', cardX + cardW - fs * 0.35, cardY + cardH / 2, cardW - imageSize - fs);
  } else if (item.kind === 'channel' || item.kind === 'subscribe' || item.kind === 'watermark' || item.kind === 'dhikr' || item.kind === 'dua' || item.kind === 'lower-third') {
    const content = setting.text || (item.kind === 'channel' ? '@اسم_حسابك' : item.title);
    const font = item.kind === 'watermark' ? fs * 0.65 : fs;
    const textW = Math.min(width * 0.72, Math.max(fs * 5, ctx.measureText(content).width + fs * 1.4));
    const cardH = font * (item.kind === 'subscribe' ? 2.25 : 1.75);
    const cardX = point.align === 'left' ? x : point.align === 'right' ? x - textW : x - textW / 2;
    const cardY = cardTop(cardH);
    if (item.kind !== 'watermark') {
      ctx.fillStyle = 'rgba(8, 18, 14, 0.78)';
      roundedRect(ctx, cardX, cardY, textW, cardH, fs * 0.42);
      ctx.fill();
      ctx.strokeStyle = setting.color;
      ctx.lineWidth = Math.max(1, fs * 0.035);
      ctx.stroke();
    }
    ctx.fillStyle = setting.color;
    if (item.kind === 'channel') {
      const platformSize = font * 0.85;
      const iconX = point.align === 'right' ? cardX + textW - platformSize : cardX + platformSize;
      drawPlatform(ctx, setting.platform, iconX, cardY + cardH / 2, platformSize);
    }
    ctx.textAlign = point.align === 'left' ? 'left' : point.align === 'right' ? 'right' : 'center';
    ctx.font = `700 ${font}px "Cairo", sans-serif`;
    ctx.fillText(content, point.align === 'left' ? cardX + fs * 0.7 : point.align === 'right' ? cardX + textW - fs * 0.7 : x, cardY + cardH / 2, textW - fs * 1.2);
  } else if (item.kind === 'surah') {
    const text = surahTitle;
    const w = Math.min(width * 0.68, Math.max(fs * 7, ctx.measureText(text).width + fs * 2.4));
    const h = fs * 2;
    const bx = point.align === 'left' ? x : point.align === 'right' ? x - w : x - w / 2;
    const by = cardTop(h);
    ctx.fillStyle = item.variant === 0 ? 'rgba(18, 36, 29, 0.58)' : item.variant === 2 ? 'rgba(8, 14, 12, 0.88)' : 'rgba(16, 37, 29, 0.82)';
    roundedRect(ctx, bx, by, w, h, item.variant === 1 ? h * 0.08 : h * 0.36);
    ctx.fill();
    ctx.strokeStyle = setting.color;
    ctx.lineWidth = Math.max(1, fs * 0.045);
    ctx.stroke();
    ctx.fillStyle = setting.color;
    ctx.font = `${item.variant === 1 ? '700' : '600'} ${fs * 0.8}px "Cairo", sans-serif`;
    ctx.fillText(text, x, by + h / 2, w - fs);
  } else if (item.kind === 'recitation' || item.kind === 'source' || item.kind === 'juz' || item.kind === 'grade' || item.kind === 'counter' || item.kind === 'sajdah' || item.kind === 'tasbih') {
    const title =
      item.kind === 'counter' && verse ? `الآية ${verse.numberInSurah} من ${verse.numberOfAyahs || '—'}` :
      item.kind === 'source' ? `${hadithSlide?.bookName || 'مصدر الحديث'} · ${hadithSlide ? hadithSlide.slideIndex + 1 : 1}` :
      item.kind === 'juz' ? `الجزء ${verse?.juz || '—'} · الحزب ${verse?.hizb || '—'}` :
      item.kind === 'grade' ? hadithSlide?.grade || 'حديث حسن' :
      item.kind === 'sajdah' ? '۩  آية سجدة  ۩' :
      item.kind === 'tasbih' ? '٣٣  ·  سُبْحَانَ الله' :
      input.reciterName || (mode === 'quran' ? 'تلاوة قرآنية' : hadithSlide?.narrator || 'حديث نبوي');
    const secondary =     item.kind === 'recitation' && mode === 'quran'
      ? `${surahTitle} · الجزء ${verse?.juz || '—'} · الحزب ${verse?.hizb || '—'}`
      : item.kind === 'recitation' ? surahTitle
      : item.kind === 'counter' && verse ? `من ${verse.surahName}` : '';
    const cardW = Math.min(width * 0.52, fs * 11);
    const cardH = fs * (secondary ? 2.8 : 1.8);
    const bx = point.align === 'left' ? x : point.align === 'right' ? x - cardW : x - cardW / 2;
    const by = cardTop(cardH);
    ctx.fillStyle = 'rgba(8, 22, 16, 0.75)';
    roundedRect(ctx, bx, by, cardW, cardH, fs * 0.3);
    ctx.fill();
    ctx.strokeStyle = setting.color;
    ctx.stroke();
    ctx.fillStyle = setting.color;
    ctx.textAlign = point.align === 'left' ? 'left' : point.align === 'right' ? 'right' : 'center';
    const imageSize = cardH * 0.62;
    const textX = point.align === 'left'
      ? bx + fs * 0.6
      : point.align === 'right'
        ? bx + cardW - (item.kind === 'recitation' ? imageSize + fs * 0.6 : fs * 0.6)
        : x;
    const textWidth = cardW - fs - (item.kind === 'recitation' ? imageSize : 0);
    ctx.font = `700 ${fs * 0.76}px "Cairo", sans-serif`;
    ctx.fillText(title, textX, by + cardH * (secondary ? 0.38 : 0.5), textWidth);
    if (secondary) {
      ctx.font = `500 ${fs * 0.56}px "Cairo", sans-serif`;
      ctx.fillText(secondary, textX, by + cardH * 0.73, textWidth);
    }
    if (item.kind === 'recitation') {
      const imageX = bx + cardW - imageSize - fs * 0.3;
      const imageY = by + (cardH - imageSize) / 2;
      const image = input.overlayImages?.[item.id] || (setting.imageData ? makeBrowserImage(setting.imageData) : null);
      drawSheikhAvatar(ctx, image, imageX, imageY, imageSize, setting.color);
    }
  } else if (item.kind === 'intro' || item.kind === 'verse-seal') {
    const label = item.kind === 'intro' ? 'بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيمِ' :
      `${verse?.numberInSurah || (hadithSlide?.slideIndex ?? 0) + 1}`;
    ctx.fillStyle = setting.color;
    ctx.textAlign = 'center';
    ctx.font = `700 ${fs * (item.kind === 'intro' ? 1.1 : 0.9)}px "Amiri", serif`;
    const labelY = anchorTop ? point.y + fs : point.y - fs;
    ctx.fillText(label, width / 2, labelY, width * 0.8);
    if (item.kind === 'verse-seal') {
      ctx.strokeStyle = setting.color;
      ctx.beginPath();
      ctx.arc(width / 2, labelY, fs * 1.1, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

export function drawStudioOverlays(input: {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeMs: number;
  durationMs?: number;
  mode: 'quran' | 'hadith';
  verse: { surahName: string; numberInSurah: number; surahNumber: number; number: number; numberOfAyahs?: number } | null;
  hadithSlide: { bookName: string; slideIndex: number; totalSlidesForHadith: number; narrator: string; grade: string; kind?: string } | null;
  reciterName?: string;
  overlays?: StudioOverlaySetting[];
  overlayImages?: Record<string, CanvasImageSource>;
}) {
  const { ctx, width, height, timeMs, mode, verse, hadithSlide } = input;
  const timeSec = timeMs / 1000;
  const cardKinds = new Set<StudioOverlayKind>([
    'sheikh', 'surah', 'recitation', 'channel', 'subscribe', 'watermark',
    'intro', 'counter', 'dhikr', 'source', 'juz', 'sajdah', 'grade', 'dua',
    'tasbih', 'lower-third', 'verse-seal',
  ]);
  const cardLanes = new Map<string, number>();
  let audioLane = 0;
  let progressLane = 0;
  const settings = input.overlays || [];
  const bottomCardPresent = settings.some((setting) => {
    const item = STUDIO_OVERLAYS.find((overlay) => overlay.id === setting.id);
    return Boolean(item && (!item.modes || item.modes.includes(mode)) && cardKinds.has(item.kind) && setting.position.startsWith('bottom'));
  });
  const bottomProgressPresent = settings.some((setting) => {
    const item = STUDIO_OVERLAYS.find((overlay) => overlay.id === setting.id);
    return item?.kind === 'progress' && setting.position.startsWith('bottom');
  });
  const sajdahVerses = new Set([
    '7:206', '13:15', '16:49', '17:107', '19:58',
    '22:18', '22:77', '25:60', '27:25', '32:15',
    '38:24', '41:37', '53:62', '84:21', '96:19',
  ]);
  for (const setting of settings) {
    const item = STUDIO_OVERLAYS.find((overlay) => overlay.id === setting.id);
    if (!item || (item.modes && !item.modes.includes(mode))) continue;
    if (item.kind === 'sajdah' && (!verse || !sajdahVerses.has(`${verse.surahNumber}:${verse.numberInSurah}`))) continue;
    let visibility = 1;
    if (item.kind === 'subscribe' && input.durationMs) {
      const remainingMs = input.durationMs - timeMs;
      if (timeMs > 4500 && remainingMs > 4500) continue;
      visibility = clamp(Math.min(timeMs / 700, remainingMs / 700), 0, 1);
    }
    const alpha = clamp(setting.opacity, 0, 100) / 100;
    const size = clamp(setting.size, 45, 170) / 100;
    let offsetY = 0;
    if (cardKinds.has(item.kind) && setting.position !== 'center') {
      const lane = cardLanes.get(setting.position) || 0;
      cardLanes.set(setting.position, lane + 1);
      offsetY = height * 0.095 * lane * (setting.position.startsWith('top') ? 1 : -1);
    }
    ctx.save();
    ctx.globalAlpha *= alpha * visibility;

    if (item.kind === 'audio') {
      const lane = audioLane++ + (bottomCardPresent ? (bottomProgressPresent ? 2 : 1) : bottomProgressPresent ? 0.6 : 0);
      drawAudioOverlay(ctx, item.id, setting.color, width, height, timeSec, size, lane);
    } else if (item.kind === 'frame') {
      drawFrame(ctx, item.variant || 0, setting.color, width, height, size);
    } else if (item.kind === 'progress') {
      const top = setting.position.startsWith('top');
      const y = top
        ? height * (0.105 + progressLane * 0.018)
        : height * ((bottomCardPresent && bottomProgressPresent ? 0.84 : bottomCardPresent ? 0.81 : 0.885) - progressLane * 0.018);
      progressLane += 1;
      const x = width * 0.07;
      const w = width * 0.86;
      const h = Math.max(3, height * (item.kind === 'progress' ? 0.008 : 0.004) * size);
      const p = input.durationMs ? clamp(timeMs / input.durationMs, 0, 1) : 0;
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      roundedRect(ctx, x, y, w, h, h / 2);
      ctx.fill();
      ctx.fillStyle = setting.color;
      roundedRect(ctx, x, y, w * p, h, h / 2);
      ctx.fill();
    } else if (item.kind === 'effect') {
      ctx.save();
      const baseAlpha = ctx.globalAlpha;
      if (item.variant === 0 || item.variant === 2) {
        const count = item.variant === 0 ? 38 : 48;
        for (let i = 0; i < count; i++) {
          const x = ((i * 193 + 37) % 997) / 997 * width;
          const drift = item.variant === 0 ? timeSec * (7 + i % 5) : 0;
          const y = item.variant === 0
            ? (height * 0.18 + (((i * 277 + drift) % 720) / 1000) * height * 0.72)
            : (((i * 307 + 61) % 991) / 991) * height * 0.66;
          const twinkle = item.variant === 2 ? 0.2 + 0.7 * Math.abs(Math.sin(timeSec * 1.6 + i)) : 0.45;
          ctx.globalAlpha = baseAlpha * twinkle;
          ctx.fillStyle = setting.color;
          ctx.beginPath();
          ctx.arc(x, y, Math.max(1, width * (item.variant === 0 ? 0.0018 : 0.0012) * size), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (item.variant === 1) {
        const ray = ctx.createLinearGradient(0, 0, 0, height * 0.65);
        ray.addColorStop(0, `${setting.color}35`);
        ray.addColorStop(1, `${setting.color}00`);
        ctx.fillStyle = ray;
        for (let i = 0; i < 7; i++) {
          const center = width * (0.12 + i * 0.13) + Math.sin(timeSec * 0.28 + i) * width * 0.025;
          ctx.beginPath();
          ctx.moveTo(center - width * 0.025 * size, 0);
          ctx.lineTo(center + width * 0.09 * size, height * 0.64);
          ctx.lineTo(center + width * 0.15 * size, height * 0.64);
          ctx.lineTo(center + width * 0.02 * size, 0);
          ctx.fill();
        }
      } else {
        const glow = ctx.createRadialGradient(width / 2, height / 2, 1, width / 2, height / 2, Math.min(width, height) * 0.28 * size);
        glow.addColorStop(0, `${setting.color}30`);
        glow.addColorStop(1, `${setting.color}00`);
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.restore();
    } else if (item.kind === 'geometry' || item.kind === 'floral' || item.kind === 'arabesque' || item.kind === 'gradient') {
      ctx.save();
      ctx.strokeStyle = setting.color;
      ctx.fillStyle = setting.color;
      ctx.lineWidth = Math.max(1, Math.min(width, height) * 0.0014 * size);
      if (item.kind === 'geometry') {
        ctx.globalAlpha *= 0.18;
        const gap = Math.min(width, height) * 0.06 * size;
        for (let x = width * 0.035; x < width; x += gap) {
          ctx.beginPath();
          ctx.moveTo(x, height * 0.03);
          ctx.lineTo(x + gap / 2, height * 0.08);
          ctx.lineTo(x, height * 0.13);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(x, height * 0.87);
          ctx.lineTo(x + gap / 2, height * 0.92);
          ctx.lineTo(x, height * 0.97);
          ctx.stroke();
        }
      } else if (item.kind === 'floral') {
        const points = [[0.055, 0.07], [0.945, 0.07], [0.055, 0.93], [0.945, 0.93]];
        for (const [px, py] of points) {
          const r = Math.min(width, height) * 0.018 * size;
          ctx.beginPath();
          for (let j = 0; j < 8; j++) {
            const a = j * Math.PI / 4;
            ctx.ellipse(width * px + Math.cos(a) * r, height * py + Math.sin(a) * r, r * 0.38, r * 0.8, a, 0, Math.PI * 2);
          }
          ctx.stroke();
        }
      } else if (item.kind === 'arabesque') {
        const y = setting.position.startsWith('top') ? height * 0.055 : height * 0.945;
        ctx.beginPath();
        for (let x = width * 0.08; x <= width * 0.92; x += width * 0.012) {
          const yy = y + Math.sin(x / width * Math.PI * 48) * height * 0.008 * size;
          if (x === width * 0.08) ctx.moveTo(x, yy);
          else ctx.lineTo(x, yy);
        }
        ctx.stroke();
      } else if (item.kind === 'gradient') {
        const grad = ctx.createLinearGradient(0, height * 0.68, 0, height);
        grad.addColorStop(0, `${setting.color}00`);
        grad.addColorStop(1, `${setting.color}2D`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, height * 0.65, width, height * 0.35);
      }
      ctx.restore();
    } else if (item.kind === 'lantern' || item.kind === 'crescent') {
      const p = getPoint(setting.position, width, height, Math.min(width, height) * 0.08);
      const r = Math.min(width, height) * 0.035 * size;
      const x = p.x;
      const y = p.y;
      ctx.save();
      ctx.fillStyle = setting.color;
      ctx.strokeStyle = setting.color;
      ctx.shadowColor = setting.color;
      ctx.shadowBlur = r * 0.8;
      if (item.kind === 'crescent') {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.arc(x + r * 0.38, y - r * 0.18, r * 0.82, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.globalAlpha *= 0.35 + 0.2 * Math.sin(timeSec * 1.2);
        ctx.beginPath();
        ctx.arc(x, y, r * 1.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha *= 2;
        ctx.strokeRect(x - r * 0.48, y - r, r * 0.96, r * 1.55);
        ctx.beginPath();
        ctx.moveTo(x - r * 0.48, y - r);
        ctx.lineTo(x, y - r * 1.35);
        ctx.lineTo(x + r * 0.48, y - r);
        ctx.stroke();
      }
      ctx.restore();
    } else if (item.kind === 'highlight') {
      const pulse = 0.4 + Math.sin(timeSec * 1.3) * 0.15;
      const halo = ctx.createRadialGradient(width / 2, height / 2, 1, width / 2, height / 2, Math.min(width, height) * 0.28 * size);
      halo.addColorStop(0, `${setting.color}${Math.round(pulse * 100).toString(16).padStart(2, '0')}`);
      halo.addColorStop(1, `${setting.color}00`);
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);
    } else {
      drawInfoCard(ctx, item, setting, {
        width,
        height,
        mode,
        verse,
        hadithSlide,
        reciterName: input.reciterName,
        overlayImages: input.overlayImages,
        offsetY,
      });
    }
    ctx.restore();
  }
}
