import type {
  BgLoopMode,
  HadithItem,
  HadithSeparatorOptions,
  HadithSeparatorStyle,
  HadithSlide,
  MediaAsset,
  QuranVerse,
  SpeechSpeed,
} from '../types/studio';

export function formatTimecode(ms: number): string {
  const safeMs = Math.max(0, Math.floor(ms));
  const totalSec = Math.floor(safeMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0'),
  ].join(':');
}

export function normalizeArabicForSearch(text: string): string {
  return (text || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u200B-\u200F\u061C\uFEFF]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Strips editorial marks, directional unicode controls, and redundant grading tags
 * while preserving authentic Arabic tashkeel (diacritics) for natural Neural TTS pronunciation.
 */
export function cleanArabicHadithForSpeech(raw: string): string {
  let text = (raw || '')
    // Invisible RTL/LTR bidi marks commonly embedded in sunnah.com exports
    .replace(/[\u200B-\u200F\u061C\u202A-\u202E\u2066-\u2069\uFEFF\u00A0]/g, ' ')
    // Common Islamic ligatures / abbreviations
    .replace(/ﷺ/g, ' صلى الله عليه وسلم ')
    .replace(/ﷻ/g, ' جل جلاله ')
    .replace(/\(\s*ص\s*\)|صلعم/g, ' صلى الله عليه وسلم ')
    .replace(/\(\s*رض\s*\)/g, ' رضي الله عنه ')
    // Remove double-parenthesized editorial grading tags like ((متفق عليه)) or ((رواه مسلم))
    .replace(/\(\s*\([^)]*\)\s*\)/g, ' ')
    // Remove standalone bracketed/parenthesized editorial citations containing رواه/متفق/صحيح/ضعيف/حسن/أخرجه
    .replace(/\([^)]*(?:متفق عليه|رواه|أخرجه|صححه|الترمذي|البخاري|مسلم|أبو داود|النسائي|ابن ماجه|الألباني)[^)]*\)/g, ' ')
    // Remove decorative quotes, brackets, markdown symbols, hashes
    .replace(/[«»﴿﴾[\]{}*_#"'“”]/g, ' ')
    // Turn slashes / em-dashes into natural short pauses
    .replace(/[—–|]+/g, '، ')
    .replace(/\s*\/\s*/g, ' ')
    // Remove standalone stray numbers inside brackets or trailing dots clusters
    .replace(/\.{2,}/g, '.')
    .replace(/،\s*،+/g, '، ')
    .replace(/\s+([.،؛:؟!])/g, '$1')
    .replace(/([.،؛:؟!])([^\s])/g, '$1 $2')
    .replace(/\s+/g, ' ')
    .trim();

  // Strip leading/trailing orphan punctuation
  text = text.replace(/^[،؛:.\s-]+/, '').trim();
  if (text && !/[.؟!]$/.test(text)) {
    text = text.replace(/[،؛:\s]+$/, '') + '.';
  }
  return text;
}

const ARABIC_UNITS_ORDINAL = [
  '',
  'الأول',
  'الثاني',
  'الثالث',
  'الرابع',
  'الخامس',
  'السادس',
  'السابع',
  'الثامن',
  'التاسع',
];

const ARABIC_TEENS_ORDINAL = [
  'العاشر',
  'الحادي عشر',
  'الثاني عشر',
  'الثالث عشر',
  'الرابع عشر',
  'الخامس عشر',
  'السادس عشر',
  'السابع عشر',
  'الثامن عشر',
  'التاسع عشر',
];

const ARABIC_TENS_ORDINAL = [
  '',
  '',
  'العشرون',
  'الثلاثون',
  'الأربعون',
  'الخمسون',
  'الستون',
  'السبعون',
  'الثمانون',
  'التسعون',
];

const ARABIC_UNITS_WITH_WAW = [
  '',
  'الحادي',
  'الثاني',
  'الثالث',
  'الرابع',
  'الخامس',
  'السادس',
  'السابع',
  'الثامن',
  'التاسع',
];

export function getArabicHadithOrdinal(index1Based: number): string {
  const n = Math.max(1, Math.floor(index1Based));
  if (n >= 1 && n <= 9) return ARABIC_UNITS_ORDINAL[n];
  if (n >= 10 && n <= 19) return ARABIC_TEENS_ORDINAL[n - 10];
  if (n >= 20 && n <= 99) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    if (ones === 0) return ARABIC_TENS_ORDINAL[tens];
    return `${ARABIC_UNITS_WITH_WAW[ones]} و${ARABIC_TENS_ORDINAL[tens]}`;
  }
  return `رقم ${n}`;
}

export function buildHadithSeparatorText(
  index1Based: number,
  style: HadithSeparatorStyle = 'intro'
): { displayTitle: string; spokenText: string } {
  const ord = getArabicHadithOrdinal(index1Based);
  const isNumericFallback = ord.startsWith('رقم ');
  const label = isNumericFallback ? `الحديث ${ord}` : `الحديث ${ord}`;

  if (style === 'numbered') {
    return {
      displayTitle: `الحديث رقم ${index1Based}`,
      spokenText: `الحديثُ رَقْمُ ${index1Based}.`,
    };
  }
  if (style === 'simple') {
    return {
      displayTitle: label,
      spokenText: `${label}.`,
    };
  }
  // 'intro' — warm broadcast transition phrase
  return {
    displayTitle: label,
    spokenText: `وَالآنَ مَعَ ${label}.`,
  };
}

export function recalibrateQuranTimeline(verses: QuranVerse[]): {
  verses: QuranVerse[];
  totalDurationMs: number;
} {
  let cursor = 0;
  const calibrated = verses.map((v) => {
    const dur = Math.max(800, Math.round(v.durationMs));
    const startMs = cursor;
    const endMs = startMs + dur;
    cursor = endMs;
    return { ...v, durationMs: dur, startMs, endMs };
  });
  return { verses: calibrated, totalDurationMs: cursor };
}

export function findActiveVerseAtTime(verses: QuranVerse[], timeMs: number): {
  verse: QuranVerse | null;
  index: number;
} {
  if (verses.length === 0) return { verse: null, index: -1 };
  const t = Math.max(0, timeMs);
  let low = 0;
  let high = verses.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const v = verses[mid];
    if (t >= v.startMs && t < v.endMs) {
      return { verse: v, index: mid };
    }
    if (t < v.startMs) {
      high = mid - 1;
    } else {
      low = mid + 1;
    }
  }
  const lastIdx = verses.length - 1;
  return { verse: verses[lastIdx], index: lastIdx };
}

export function getSpeedMultiplier(speed: SpeechSpeed): number {
  if (speed === 'slow') return 1.25;
  if (speed === 'fast') return 0.8;
  return 1.0;
}

export function getEdgeRatePercent(speed: SpeechSpeed): number {
  if (speed === 'slow') return -10;
  if (speed === 'fast') return 12;
  return -2;
}

export function splitHadithIntoSlides(
  hadith: HadithItem,
  speed: SpeechSpeed = 'medium',
  maxCharsPerSlide = 195
): HadithSlide[] {
  const clean = hadith.text
    .replace(/[\u200B-\u200F\u061C\uFEFF\u00A0]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!clean) return [];

  // Prefer natural sentence boundaries first (periods, colons, semicolons, closing quotes)
  // so Edge Neural TTS delivers smooth continuous Arabic phrasing without choppy breaks
  const rawSegments = clean
    .split(/(?<=[.؛:!؟»])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buffer = '';

  for (const seg of rawSegments) {
    if (seg.length > maxCharsPerSlide) {
      if (buffer) {
        chunks.push(buffer.trim());
        buffer = '';
      }
      // Split overly long sentence gently at commas first, then word boundary
      const subParts = seg.split(/(?<=،)\s+/).map((p) => p.trim()).filter(Boolean);
      for (const part of subParts) {
        if (part.length > maxCharsPerSlide) {
          const words = part.split(' ');
          let wordLine = '';
          for (const word of words) {
            if ((wordLine + ' ' + word).trim().length > maxCharsPerSlide && wordLine) {
              chunks.push(wordLine.trim());
              wordLine = word;
            } else {
              wordLine = (wordLine + ' ' + word).trim();
            }
          }
          if (wordLine) chunks.push(wordLine.trim());
        } else if ((buffer + ' ' + part).trim().length > maxCharsPerSlide && buffer) {
          chunks.push(buffer.trim());
          buffer = part;
        } else {
          buffer = (buffer + ' ' + part).trim();
        }
      }
    } else if ((buffer + ' ' + seg).trim().length > maxCharsPerSlide && buffer) {
      chunks.push(buffer.trim());
      buffer = seg;
    } else {
      buffer = (buffer + ' ' + seg).trim();
    }
  }
  if (buffer) chunks.push(buffer.trim());

  const speedFactor = getSpeedMultiplier(speed);
  return chunks.map((text, idx) => {
    const spokenText = cleanArabicHadithForSpeech(text);
    const words = (spokenText || text).split(/\s+/).filter(Boolean).length;
    const durationMs = Math.max(3000, Math.round((words * 590 + 1300) * speedFactor));
    return {
      id: `${hadith.id}-slide-${idx}`,
      kind: 'hadith',
      hadithId: hadith.id,
      hadithTitle: hadith.title,
      bookName: hadith.bookName,
      narrator: hadith.narrator,
      grade: hadith.grade,
      text,
      spokenText,
      slideIndex: idx,
      totalSlidesForHadith: chunks.length,
      durationMs,
      startMs: 0,
      endMs: durationMs,
    };
  });
}

export function buildHadithSequenceTimeline(
  hadiths: HadithItem[],
  speed: SpeechSpeed,
  separatorOptions?: Partial<HadithSeparatorOptions>
): { slides: HadithSlide[]; totalDurationMs: number } {
  const sepEnabled = separatorOptions?.enabled ?? true;
  const sepStyle: HadithSeparatorStyle = separatorOptions?.style ?? 'intro';
  const includeFirst = separatorOptions?.includeFirst ?? false;
  const speedFactor = getSpeedMultiplier(speed);

  const allSlides: HadithSlide[] = [];
  let cursor = 0;

  for (let hIdx = 0; hIdx < hadiths.length; hIdx++) {
    const hadith = hadiths[hIdx];
    const shouldInsertSeparator = sepEnabled && (hIdx > 0 || (includeFirst && hadiths.length > 0));

    if (shouldInsertSeparator) {
      const ordinalNum = hIdx + 1;
      const { displayTitle, spokenText } = buildHadithSeparatorText(ordinalNum, sepStyle);
      const sepDurationMs = Math.round((sepStyle === 'intro' ? 2900 : 2300) * speedFactor);
      const startMs = cursor;
      const endMs = startMs + sepDurationMs;
      cursor = endMs;
      allSlides.push({
        id: `sep-${hIdx}-${hadith.id}`,
        kind: 'separator',
        separatorOrdinal: ordinalNum,
        hadithId: hadith.id,
        hadithTitle: hadith.title,
        bookName: hadith.bookName,
        narrator: hadith.narrator,
        grade: hadith.grade,
        text: displayTitle,
        spokenText,
        slideIndex: 0,
        totalSlidesForHadith: 1,
        durationMs: sepDurationMs,
        startMs,
        endMs,
      });
    }

    const slides = splitHadithIntoSlides(hadith, speed);
    for (const slide of slides) {
      const startMs = cursor;
      const endMs = startMs + slide.durationMs;
      cursor = endMs;
      allSlides.push({ ...slide, startMs, endMs });
    }
  }

  return { slides: allSlides, totalDurationMs: cursor };
}

export function findActiveSlideAtTime(slides: HadithSlide[], timeMs: number): {
  slide: HadithSlide | null;
  index: number;
} {
  if (slides.length === 0) return { slide: null, index: -1 };
  const t = Math.max(0, timeMs);
  for (let i = 0; i < slides.length; i++) {
    if (t >= slides[i].startMs && t < slides[i].endMs) {
      return { slide: slides[i], index: i };
    }
  }
  return { slide: slides[slides.length - 1], index: slides.length - 1 };
}

/**
 * Computes active background asset and local playback offset for all 4 playback modes:
 * - 'full-continuous': Plays each selected clip sequentially for its FULL original length without cutting or repeating.
 *                      If audio outlasts the sum of all chosen clips, holds gently on the last clip.
 * - 'single-hold': Holds the first chosen background continuously until the very end.
 * - 'auto-extend': Evenly distributes/stretches selected scenes across totalDurationMs.
 * - 'auto-rotate': Seamless infinite rotation across selected scenes (supports 20+ hour videos).
 */
export function getBackgroundAtTime(
  timeMs: number,
  selectedAssets: MediaAsset[],
  loopMode: BgLoopMode,
  totalDurationMs?: number
): {
  asset: MediaAsset | null;
  localTimeSec: number;
  crossfadeAlpha: number;
} {
  if (selectedAssets.length === 0) {
    return { asset: null, localTimeSec: 0, crossfadeAlpha: 0 };
  }

  const safeSec = Math.max(0, timeMs) / 1000;

  if (loopMode === 'single-hold' || selectedAssets.length === 1) {
    const asset = selectedAssets[0];
    const durSec = Math.max(10, asset.durationSec || 45);
    return { asset, localTimeSec: safeSec % durSec, crossfadeAlpha: 0 };
  }

  if (loopMode === 'full-continuous') {
    let elapsed = 0;
    for (let i = 0; i < selectedAssets.length; i++) {
      const asset = selectedAssets[i];
      const dur = Math.max(10, asset.durationSec || 30);
      if (safeSec < elapsed + dur) {
        const localTimeSec = safeSec - elapsed;
        const remaining = dur - localTimeSec;
        const crossfadeAlpha = i < selectedAssets.length - 1 && remaining < 1.2 ? 1 - remaining / 1.2 : 0;
        return { asset, localTimeSec, crossfadeAlpha };
      }
      elapsed += dur;
    }
    const last = selectedAssets[selectedAssets.length - 1];
    const lastDur = Math.max(10, last.durationSec || 30);
    return { asset: last, localTimeSec: Math.max(0, safeSec - elapsed) % lastDur, crossfadeAlpha: 0 };
  }

  if (loopMode === 'auto-extend') {
    const totalSec = Math.max(10, (totalDurationMs || 60_000) / 1000);
    const segmentSec = totalSec / selectedAssets.length;
    const clampedSec = Math.min(safeSec, totalSec - 0.001);
    const idx = Math.min(selectedAssets.length - 1, Math.floor(clampedSec / segmentSec));
    const asset = selectedAssets[idx];
    const inSegmentSec = clampedSec - idx * segmentSec;
    const remaining = segmentSec - inSegmentSec;
    const crossfadeWindow = Math.min(1.8, segmentSec * 0.15);
    const crossfadeAlpha =
      idx < selectedAssets.length - 1 && remaining < crossfadeWindow
        ? 1 - remaining / crossfadeWindow
        : 0;
    const assetDur = Math.max(10, asset.durationSec || 45);
    return { asset, localTimeSec: inSegmentSec % assetDur, crossfadeAlpha };
  }

  // 'auto-rotate' — seamless infinite loop across selected scenes
  const totalCycleSec = selectedAssets.reduce((acc, a) => acc + Math.max(12, a.durationSec || 30), 0);
  const timeInCycle = safeSec % totalCycleSec;

  let elapsed = 0;
  for (const asset of selectedAssets) {
    const dur = Math.max(12, asset.durationSec || 30);
    if (timeInCycle < elapsed + dur) {
      const localTimeSec = timeInCycle - elapsed;
      const remaining = dur - localTimeSec;
      const crossfadeAlpha = remaining < 1.2 ? 1 - remaining / 1.2 : 0;
      return { asset, localTimeSec, crossfadeAlpha };
    }
    elapsed += dur;
  }

  return { asset: selectedAssets[0], localTimeSec: 0, crossfadeAlpha: 0 };
}
