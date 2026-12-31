import type { AspectRatio, HadithSlide, QuranVerse, StudioMode } from '../types/studio';
import { SURAHS_CATALOG } from '../data/quranCatalog';

export interface ResolutionSpec {
  width: number;
  height: number;
  label: string;
  platformHint: string;
}

export interface ExportChunkPlan {
  chunkIndex: number;
  startMs: number;
  endMs: number;
  durationMs: number;
}

export const MAX_SUPPORTED_DURATION_MS = 48 * 60 * 60 * 1000; // 48 hours (full Mushaf × repeats)

// Selections up to this length are exported as a single MP4 file.
export const SINGLE_FILE_MAX_MS = 30 * 60 * 1000; // 30 minutes

// Longer selections are split into independent MP4 files. Multi-surah selections become one
// file per surah; a single surah longer than this limit is split into balanced parts.
export const MAX_PART_DURATION_MS = 150 * 60 * 1000; // 2.5 hours
export const OVERSIZED_PART_TARGET_MS = 45 * 60 * 1000; // 45 minutes
export const REPEATED_PART_TARGET_MS = 30 * 60 * 1000; // 30 minutes
export const HADITH_PART_TARGET_MS = 20 * 60 * 1000; // 20 minutes

export interface ExportPart {
  index: number;
  startMs: number;
  endMs: number;
  label: string;
  labelEn: string;
  filename: string;
  surahNumber?: number;
}

// 'separate' = one MP4 per planned part (surah/segment).
// 'grouped'  = consecutive parts merged into medium MP4 files.
// 'single'   = every part merged into one complete MP4 (only for small enough totals).
export type ExportLayout = 'separate' | 'grouped' | 'single';

export interface ExportFileGroup {
  index: number;
  startMs: number;
  endMs: number;
  durationMs: number;
  label: string;
  labelEn: string;
  filename: string;
  parts: ExportPart[];
}

// Merged files stay around this length so each browser-rendered MP4 remains a safe size.
export const MERGED_FILE_TARGET_MS = 30 * 60 * 1000; // 30 minutes

// Output rate measured from real exports of the browser encoder (80 kbps mono audio + still-image
// H.264 video track at CRF 30 with full-screen photo backgrounds): ~30 KB/s at 1080p, ~20 KB/s at
// 720p. A ~15% margin covers surahs whose verses are shorter and therefore add keyframes faster.
const ESTIMATED_BYTES_PER_SEC: Record<'1080p' | '720p', number> = {
  '1080p': 30_000,
  '720p': 20_000,
};

// A merged MP4 keeps its temporary parts and the joined copy in browser memory at once,
// so a single complete file is only offered while the output stays well under the
// browser's WebAssembly memory limit.
export const SINGLE_FILE_SAFE_BYTES = 200 * 1024 * 1024; // 200 MB

// Measured native (ffmpeg) output: 80 kbps mono AAC (~10 KB/s) + one H.264 still frame per verse
// at CRF 32 (~12 KB/s at 1080p). This keeps a full-Mushaf single file near ~1 GB instead of ~4 GB.
const NATIVE_ESTIMATED_BYTES_PER_SEC: Record<'1080p' | '720p', number> = {
  '1080p': 22_000,
  '720p': 15_000,
};

export function estimateExportBytes(totalDurationMs: number, quality: '1080p' | '720p'): number {
  const seconds = Math.max(0, totalDurationMs) / 1000;
  return Math.round(seconds * ESTIMATED_BYTES_PER_SEC[quality]);
}

export function estimateNativeExportBytes(
  totalDurationMs: number,
  quality: '1080p' | '720p'
): number {
  const seconds = Math.max(0, totalDurationMs) / 1000;
  return Math.round(seconds * NATIVE_ESTIMATED_BYTES_PER_SEC[quality]);
}

export function planSingleFileAllowed(totalDurationMs: number, quality: '1080p' | '720p'): boolean {
  return estimateExportBytes(totalDurationMs, quality) <= SINGLE_FILE_SAFE_BYTES;
}

export interface PlanExportPartsInput {
  mode: StudioMode;
  verses: QuranVerse[];
  hadithSlides: HadithSlide[];
  totalDurationMs: number;
}

function padNumber(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

function surahEnglishName(surahNumber: number, fallback: string): string {
  const meta = SURAHS_CATALOG.find((s) => s.number === surahNumber);
  return meta?.englishName || fallback;
}

const ARABIC_PART_ORDINALS = [
  'الأول',
  'الثاني',
  'الثالث',
  'الرابع',
  'الخامس',
  'السادس',
  'السابع',
  'الثامن',
  'التاسع',
  'العاشر',
];

function arabicPartOrdinal(ordinal: number): string {
  return ARABIC_PART_ORDINALS[ordinal - 1] || String(ordinal);
}

function sanitizeFilenamePart(value: string): string {
  const cleaned = value.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || 'سورة';
}

// Surah files are named after the surah itself ("سورة الفاتحة.mp4"), never a numeric code.
function surahNameWithPrefix(surahNumber: number, fallback: string): string {
  const meta = SURAHS_CATALOG.find((s) => s.number === surahNumber);
  const raw = (meta?.name || fallback || '').trim();
  if (!raw) return `سورة ${surahNumber}`;
  return raw.startsWith('سورة') ? raw : `سورة ${raw}`;
}

function quranSurahFilename(verses: QuranVerse[], suffix = ''): string {
  const first = verses[0];
  const last = verses[verses.length - 1];
  const firstName = surahNameWithPrefix(first.surahNumber, first.surahName);
  const lastName = surahNameWithPrefix(last.surahNumber, last.surahName);
  const base = first.surahNumber === last.surahNumber ? firstName : `${firstName} - ${lastName}`;
  return `${sanitizeFilenamePart(base)}${suffix}.mp4`;
}

function makeQuranLabel(verses: QuranVerse[]): { label: string; labelEn: string } {
  const first = verses[0];
  const last = verses[verses.length - 1];
  if (first.surahNumber === last.surahNumber) {
    const english = surahEnglishName(first.surahNumber, first.surahName);
    return { label: first.surahName, labelEn: english };
  }
  const englishFirst = surahEnglishName(first.surahNumber, first.surahName);
  const englishLast = surahEnglishName(last.surahNumber, last.surahName);
  return {
    label: `${first.surahName} – ${last.surahName}`,
    labelEn: `${englishFirst} – ${englishLast}`,
  };
}

function buildSingleFilePart(
  startMs: number,
  endMs: number,
  label: string,
  labelEn: string,
  filename: string,
  surahNumber?: number
): ExportPart {
  return { index: 0, startMs, endMs, label, labelEn, filename, surahNumber };
}

function splitVersesGroupIntoBalancedParts(
  verses: QuranVerse[],
  startMs: number,
  endMs: number
): Array<{ startMs: number; endMs: number; verses: QuranVerse[] }> {
  const durationMs = Math.max(1, endMs - startMs);
  const partCount = Math.max(2, Math.ceil(durationMs / OVERSIZED_PART_TARGET_MS));
  const targetMs = durationMs / partCount;
  const groups: Array<{ startMs: number; endMs: number; verses: QuranVerse[] }> = [];
  let current: QuranVerse[] = [];
  let currentStart = startMs;

  for (let i = 0; i < verses.length; i++) {
    const v = verses[i];
    const elapsed = v.startMs - currentStart;
    const remainingVerses = verses.length - i;
    if (current.length > 0 && elapsed >= targetMs && remainingVerses > 0) {
      const prev = current[current.length - 1];
      groups.push({ startMs: currentStart, endMs: prev.endMs, verses: current });
      current = [];
      currentStart = v.startMs;
    }
    current.push(v);
  }
  if (current.length > 0) {
    const prev = current[current.length - 1];
    groups.push({ startMs: currentStart, endMs: prev.endMs, verses: current });
  }
  return groups;
}

function planRepeatedQuranParts(verses: QuranVerse[], totalDurationMs: number): ExportPart[] {
  const cycleMs = verses[verses.length - 1].endMs;
  if (cycleMs <= 0) return [];

  const virtual: Array<{ startMs: number; endMs: number; surahNumber: number }> = [];
  for (let cycle = 0; cycle * cycleMs < totalDurationMs; cycle++) {
    const offset = cycle * cycleMs;
    for (const v of verses) {
      const s = offset + v.startMs;
      if (s >= totalDurationMs) break;
      const e = Math.min(totalDurationMs, offset + v.endMs);
      if (e > s) virtual.push({ startMs: s, endMs: e, surahNumber: v.surahNumber });
    }
  }
  if (virtual.length === 0) return [];

  const rawParts: Array<{ startMs: number; endMs: number }> = [];
  let partStart = 0;
  let lastEnd = 0;
  for (let i = 0; i < virtual.length; i++) {
    const item = virtual[i];
    if (item.endMs - partStart > REPEATED_PART_TARGET_MS && lastEnd > partStart) {
      rawParts.push({ startMs: partStart, endMs: lastEnd });
      partStart = item.startMs;
    }
    lastEnd = item.endMs;
  }
  if (lastEnd > partStart) rawParts.push({ startMs: partStart, endMs: lastEnd });

  const count = rawParts.length;
  return rawParts.map((part, idx) => ({
    index: idx,
    startMs: part.startMs,
    endMs: part.endMs,
    label: count > 1 ? `الجزء ${idx + 1} من ${count}` : 'تلاوة مكررة',
    labelEn: count > 1 ? `Part ${idx + 1} of ${count}` : 'Repeated recitation',
    filename:
      count > 1
        ? `تلاوة مكررة - الجزء ${arabicPartOrdinal(idx + 1)}.mp4`
        : 'تلاوة مكررة.mp4',
  }));
}

function planQuranParts(verses: QuranVerse[], totalDurationMs: number): ExportPart[] {
  if (verses.length === 0) return [];
  const cycleMs = verses[verses.length - 1].endMs;
  const firstVerse = verses[0];
  const lastVerse = verses[verses.length - 1];

  if (totalDurationMs <= SINGLE_FILE_MAX_MS) {
    const { label, labelEn } = makeQuranLabel(verses);
    const filename = quranSurahFilename(verses);
    return [
      buildSingleFilePart(0, totalDurationMs, label, labelEn, filename, firstVerse.surahNumber),
    ];
  }

  const toDurationMs = Math.max(0, cycleMs || lastVerse.endMs);
  if (totalDurationMs > toDurationMs + 50) {
    const repeated = planRepeatedQuranParts(verses, totalDurationMs);
    if (repeated.length > 0) return repeated;
  }

  const groups: QuranVerse[][] = [];
  for (const v of verses) {
    const lastGroup = groups[groups.length - 1];
    if (lastGroup && lastGroup[0].surahNumber === v.surahNumber) {
      lastGroup.push(v);
    } else {
      groups.push([v]);
    }
  }

  const rawParts: Array<{
    startMs: number;
    endMs: number;
    verses: QuranVerse[];
    partOrdinal?: number;
    partTotal?: number;
  }> = [];

  for (const group of groups) {
    const groupStart = group[0].startMs;
    const groupEnd = group[group.length - 1].endMs;
    const duration = groupEnd - groupStart;
    if (duration > MAX_PART_DURATION_MS) {
      const split = splitVersesGroupIntoBalancedParts(group, groupStart, groupEnd);
      split.forEach((piece, idx) => {
        rawParts.push({
          startMs: piece.startMs,
          endMs: piece.endMs,
          verses: piece.verses,
          partOrdinal: idx + 1,
          partTotal: split.length,
        });
      });
    } else {
      rawParts.push({ startMs: groupStart, endMs: groupEnd, verses: group });
    }
  }

  const usedFilenames = new Set<string>();
  return rawParts.map((raw, idx) => {
    const first = raw.verses[0];
    const isSplitSurah = Boolean(raw.partTotal && raw.partTotal > 1);
    const english = surahEnglishName(first.surahNumber, first.surahName);
    let label = first.surahName;
    let labelEn = english;
    let filename = quranSurahFilename(raw.verses);
    if (isSplitSurah) {
      const partOrdinal = raw.partOrdinal as number;
      label = `${first.surahName} — الجزء ${partOrdinal} من ${raw.partTotal}`;
      labelEn = `${english} — Part ${partOrdinal} of ${raw.partTotal}`;
      filename = quranSurahFilename(raw.verses, ` - الجزء ${arabicPartOrdinal(partOrdinal)}`);
    }
    let unique = filename;
    let dup = 2;
    while (usedFilenames.has(unique)) {
      unique = filename.replace(/\.mp4$/, `-${dup}.mp4`);
      dup += 1;
    }
    usedFilenames.add(unique);
    return {
      index: idx,
      startMs: raw.startMs,
      endMs: raw.endMs,
      label,
      labelEn,
      filename: unique,
      surahNumber: first.surahNumber,
    };
  });
}

function planHadithParts(hadithSlides: HadithSlide[], totalDurationMs: number): ExportPart[] {
  if (totalDurationMs <= SINGLE_FILE_MAX_MS || hadithSlides.length === 0) {
    return [
      buildSingleFilePart(0, totalDurationMs, 'فيديو الحديث', 'Hadith video', 'hadith-video.mp4'),
    ];
  }

  const rawParts: Array<{ startMs: number; endMs: number }> = [];
  let partStart = 0;
  let lastEnd = 0;
  for (const slide of hadithSlides) {
    if (slide.endMs - partStart > HADITH_PART_TARGET_MS && lastEnd > partStart) {
      rawParts.push({ startMs: partStart, endMs: lastEnd });
      partStart = slide.startMs;
    }
    lastEnd = slide.endMs;
  }
  if (lastEnd > partStart) rawParts.push({ startMs: partStart, endMs: lastEnd });

  const count = rawParts.length;
  return rawParts.map((part, idx) => ({
    index: idx,
    startMs: part.startMs,
    endMs: part.endMs,
    label: count > 1 ? `الأحاديث — الجزء ${idx + 1} من ${count}` : 'فيديو الحديث',
    labelEn: count > 1 ? `Hadiths — Part ${idx + 1} of ${count}` : 'Hadith video',
    filename: `hadith-part-${padNumber(idx + 1, 2)}.mp4`,
  }));
}

export function planExportParts(input: PlanExportPartsInput): ExportPart[] {
  const total = Math.max(1000, Math.min(Math.round(input.totalDurationMs), MAX_SUPPORTED_DURATION_MS));
  const parts =
    input.mode === 'quran'
      ? planQuranParts(input.verses, total)
      : planHadithParts(input.hadithSlides, total);
  return parts.length > 0
    ? parts
    : [
        buildSingleFilePart(
          0,
          total,
          input.mode === 'quran' ? 'تلاوة' : 'فيديو الحديث',
          input.mode === 'quran' ? 'Recitation' : 'Hadith video',
          input.mode === 'quran' ? 'quran-video.mp4' : 'hadith-video.mp4'
        ),
      ];
}

export function planExportGroups(parts: ExportPart[], layout: ExportLayout): ExportFileGroup[] {
  if (parts.length === 0) return [];

  const toGroup = (groupParts: ExportPart[], index: number, filename: string, label: string, labelEn: string): ExportFileGroup => {
    const first = groupParts[0];
    const last = groupParts[groupParts.length - 1];
    return {
      index,
      startMs: first.startMs,
      endMs: last.endMs,
      durationMs: Math.max(0, last.endMs - first.startMs),
      label,
      labelEn,
      filename,
      parts: groupParts,
    };
  };

  if (layout === 'separate' || parts.length === 1) {
    return parts.map((part, idx) =>
      toGroup([part], idx, part.filename, part.label, part.labelEn)
    );
  }

  if (layout === 'single') {
    const first = parts[0];
    const last = parts[parts.length - 1];
    const surahNumbers = parts
      .map((p) => p.surahNumber)
      .filter((n): n is number => typeof n === 'number');
    // A full Mushaf can yield more than 114 parts when a long surah is split, so compare
    // the ordered unique surah list instead of the raw part count.
    const uniqueSurahs = Array.from(new Set(surahNumbers));
    const isFullMushaf =
      uniqueSurahs.length === 114 && uniqueSurahs.every((n, i) => n === i + 1);
    const isMultiSurah = parts.length > 1;
    const label = isFullMushaf
      ? 'المصحف الكامل'
      : isMultiSurah
      ? `${first.label} – ${last.label}`
      : first.label;
    const labelEn = isFullMushaf
      ? 'Full Mushaf'
      : isMultiSurah
      ? `${first.labelEn} – ${last.labelEn}`
      : first.labelEn;
    let filename = first.filename;
    if (isFullMushaf) {
      filename = 'المصحف الكامل.mp4';
    } else if (isMultiSurah) {
      const from = surahNameWithPrefix(first.surahNumber ?? 0, first.label);
      const to = surahNameWithPrefix(last.surahNumber ?? 0, last.label);
      filename = `${sanitizeFilenamePart(`${from} إلى ${to}`)} - فيديو كامل.mp4`;
    }
    return [toGroup(parts, 0, filename, label, labelEn)];
  }

  const rawGroups: ExportPart[][] = [];
  let current: ExportPart[] = [];
  let currentStart = 0;
  for (const part of parts) {
    const duration = Math.max(0, part.endMs - part.startMs);
    if (current.length === 0) {
      current = [part];
      currentStart = part.startMs;
      if (duration >= MERGED_FILE_TARGET_MS) {
        rawGroups.push(current);
        current = [];
      }
      continue;
    }
    const currentEnd = current[current.length - 1].endMs;
    if (currentEnd - currentStart + duration > MERGED_FILE_TARGET_MS) {
      rawGroups.push(current);
      current = [part];
      currentStart = part.startMs;
      if (duration >= MERGED_FILE_TARGET_MS) {
        rawGroups.push(current);
        current = [];
      }
    } else {
      current.push(part);
    }
  }
  if (current.length > 0) rawGroups.push(current);

  const usedFilenames = new Set<string>();
  const makeUniqueFilename = (base: string): string => {
    let unique = base;
    let dup = 2;
    while (usedFilenames.has(unique)) {
      unique = base.replace(/\.mp4$/, ` - ${dup}.mp4`);
      dup += 1;
    }
    usedFilenames.add(unique);
    return unique;
  };

  return rawGroups.map((groupParts, idx) => {
    const first = groupParts[0];
    const last = groupParts[groupParts.length - 1];
    let baseFilename: string;
    if (groupParts.length === 1) {
      baseFilename = first.filename;
    } else {
      const surahNumbers = groupParts
        .map((p) => p.surahNumber)
        .filter((n): n is number => typeof n === 'number');
      baseFilename =
        surahNumbers.length === groupParts.length
          ? `${sanitizeFilenamePart(
              `${surahNameWithPrefix(surahNumbers[0], first.label)} - ${surahNameWithPrefix(
                surahNumbers[surahNumbers.length - 1],
                last.label
              )}`
            )}.mp4`
          : `${sanitizeFilenamePart(`${first.label} - ${last.label}`)}.mp4`;
    }
    return toGroup(
      groupParts,
      idx,
      makeUniqueFilename(baseFilename),
      `${first.label} – ${last.label}`,
      `${first.labelEn} – ${last.labelEn}`
    );
  });
}

export function planChunkedRange(
  startMs: number,
  endMs: number,
  chunkDurationMs = 180_000
): ExportChunkPlan[] {
  const from = Math.max(0, Math.round(startMs));
  const to = Math.max(from, Math.round(endMs));
  const safeChunkMs = Math.max(10_000, Math.round(chunkDurationMs));
  const chunks: ExportChunkPlan[] = [];
  let cursor = from;
  let idx = 0;
  while (cursor < to) {
    const end = Math.min(to, cursor + safeChunkMs);
    chunks.push({ chunkIndex: idx, startMs: cursor, endMs: end, durationMs: end - cursor });
    cursor = end;
    idx += 1;
  }
  return chunks;
}

export function getResolutionDimensions(
  aspectRatio: AspectRatio,
  quality: '1080p' | '720p' = '1080p'
): ResolutionSpec {
  const scale = quality === '720p' ? 2 / 3 : 1;
  switch (aspectRatio) {
    case '9:16':
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1920 * scale),
        label: 'طولي 9:16',
        platformHint: 'TikTok · Reels · Shorts',
      };
    case '1:1':
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1080 * scale),
        label: 'مربع 1:1',
        platformHint: 'Instagram · منشورات التواصل',
      };
    case '4:5':
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1350 * scale),
        label: 'عمودي إنستغرام 4:5',
        platformHint: 'Instagram Feed · Facebook',
      };
    case '3:4':
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1440 * scale),
        label: 'بطاقة طولية 3:4',
        platformHint: 'منشورات عمودية · X · WhatsApp',
      };
    case '4:3':
      return {
        width: Math.round(1440 * scale),
        height: Math.round(1080 * scale),
        label: 'كلاسيكي عرضي 4:3',
        platformHint: 'عروض · شاشات كلاسيكية',
      };
    case '21:9':
      return {
        width: Math.round(2560 * scale),
        height: Math.round(1080 * scale),
        label: 'سينمائي عريض 21:9',
        platformHint: 'YouTube Cinema · شاشات عريضة',
      };
    case '2:3':
      return {
        width: Math.round(1080 * scale),
        height: Math.round(1620 * scale),
        label: 'بوستر 2:3',
        platformHint: 'Pinterest · منشورات طويلة',
      };
    case '16:9':
    default:
      return {
        width: Math.round(1920 * scale),
        height: Math.round(1080 * scale),
        label: 'عرضي 16:9',
        platformHint: 'YouTube · الشاشات الكبيرة',
      };
  }
}

export function planChunkedExport(
  totalDurationMs: number,
  chunkDurationMs = 120_000 // 2-minute memory-safe chunks
): ExportChunkPlan[] {
  const clampedTotal = Math.min(Math.max(1000, Math.round(totalDurationMs)), MAX_SUPPORTED_DURATION_MS);
  const safeChunkMs = Math.max(10_000, Math.round(chunkDurationMs));
  const chunks: ExportChunkPlan[] = [];

  let cursor = 0;
  let idx = 0;
  while (cursor < clampedTotal) {
    const end = Math.min(clampedTotal, cursor + safeChunkMs);
    chunks.push({
      chunkIndex: idx,
      startMs: cursor,
      endMs: end,
      durationMs: end - cursor,
    });
    cursor = end;
    idx += 1;
  }

  return chunks;
}

export function calculateEtaSeconds(percent: number, elapsedMs: number): number | null {
  if (percent <= 1 || elapsedMs <= 200) return null;
  if (percent >= 100) return 0;
  const totalEstimatedMs = (elapsedMs / percent) * 100;
  const remainingMs = Math.max(0, totalEstimatedMs - elapsedMs);
  return Math.ceil(remainingMs / 1000);
}

export function formatEtaArabic(etaSeconds: number | null): string {
  if (etaSeconds === null) return 'جاري الحساب...';
  if (etaSeconds <= 0) return 'ثوانٍ معدودة';
  const hrs = Math.floor(etaSeconds / 3600);
  const mins = Math.floor((etaSeconds % 3600) / 60);
  const secs = etaSeconds % 60;
  if (hrs > 0) return `${hrs} س ${mins} د`;
  if (mins > 0) return `${mins} د ${secs} ث`;
  return `${secs} ثانية`;
}
