import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import {
  SURAHS_CATALOG,
  RECITERS,
  FALLBACK_FATIHA_VERSES,
  buildEveryAyahUrl,
  buildMp3QuranSurahUrl,
} from '../data/quranCatalog.ts';
import type {
  QuranQueueItem,
  QuranSelectionMode,
  QuranVerse,
  ReciterMeta,
} from '../types/studio.ts';
import { recalibrateQuranTimeline } from '../utils/timeline.ts';

// Cross-platform temp root (os.tmpdir()); a literal '/tmp' resolves to the drive root on Windows.
const QURAN_CACHE_DIR = path.join(os.tmpdir(), 'mishkat', 'mishkat_quran_cache');
const EDITION_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const VERSES_TTL_MS = 14 * 24 * 60 * 60 * 1000;

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 8000
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function estimateArabicDurationMs(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(3200, Math.round(words * 680 + 1200));
}

export function getFallbackFatihaWithTiming(reciter: ReciterMeta): QuranVerse[] {
  const luhaidanTimings: Array<[number, number]> = [
    [0, 8930],
    [8937, 12787],
    [13020, 15068],
    [15068, 17948],
    [18300, 22509],
    [22830, 26549],
    [26910, 40530],
  ];
  const rawSurahUrl = buildMp3QuranSurahUrl(reciter.mp3QuranBaseUrl, 1);
  const proxiedSurahUrl = `/api/proxy/audio?url=${encodeURIComponent(rawSurahUrl)}`;

  let cursor = 0;
  return FALLBACK_FATIHA_VERSES.map((v, idx) => {
    const timing = reciter.id === 'luhaidan' ? luhaidanTimings[idx] : undefined;
    const surahStartMs = timing ? timing[0] : cursor;
    const surahEndMs = timing ? timing[1] : cursor + v.durationMs;
    const durationMs = Math.max(1000, surahEndMs - surahStartMs);
    const startMs = cursor;
    const endMs = startMs + durationMs;
    cursor = endMs;
    return {
      ...v,
      audioUrl: proxiedSurahUrl,
      surahAudioUrl: proxiedSurahUrl,
      surahStartMs,
      surahEndMs,
      fallbackAudioUrl: reciter.everyAyahFolder
        ? buildEveryAyahUrl(reciter.everyAyahFolder, 1, v.numberInSurah)
        : undefined,
      durationMs,
      startMs,
      endMs,
    };
  });
}

/* -------------------------------------------------------------------------- */
/*  Whole-Quran text editions (one request per edition, disk-cached)          */
/* -------------------------------------------------------------------------- */

interface EditionAyah {
  s: number;
  a: number;
  t: string;
  j?: number;
  h?: number;
}
type EditionMap = Map<number, EditionAyah[]>;
const editionMemoryCache = new Map<string, EditionMap>();
const editionLoading = new Map<string, Promise<EditionMap>>();

function safeEditionFileName(edition: string): string {
  return edition.replace(/[^a-z0-9._-]/gi, '_').slice(0, 60);
}

async function readEditionFromDisk(edition: string): Promise<EditionMap | null> {
  try {
    const file = path.join(QURAN_CACHE_DIR, `edition_${safeEditionFileName(edition)}.json`);
    const stat = await fsp.stat(file);
    if (Date.now() - stat.mtimeMs > EDITION_TTL_MS) return null;
    const raw = JSON.parse(await fsp.readFile(file, 'utf8')) as { items: EditionAyah[] } | EditionAyah[];
    const items = Array.isArray(raw) ? raw : raw.items;
    if (!Array.isArray(items) || items.length < 6000) return null;
    return buildEditionMap(items);
  } catch {
    return null;
  }
}

function buildEditionMap(items: EditionAyah[]): EditionMap {
  const map: EditionMap = new Map();
  for (const item of items) {
    let list = map.get(item.s);
    if (!list) {
      list = [];
      map.set(item.s, list);
    }
    list.push(item);
  }
  return map;
}

async function writeEditionToDisk(edition: string, items: EditionAyah[]): Promise<void> {
  try {
    await fsp.mkdir(QURAN_CACHE_DIR, { recursive: true });
    const file = path.join(QURAN_CACHE_DIR, `edition_${safeEditionFileName(edition)}.json`);
    const tmp = `${file}.${process.pid}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify({ items }), 'utf8');
    await fsp.rename(tmp, file);
  } catch {
    // Disk cache is best-effort only
  }
}

async function fetchWholeEdition(edition: string): Promise<EditionMap> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetchWithTimeout(
        `https://api.alquran.cloud/v1/quran/${encodeURIComponent(edition)}`,
        {},
        25000
      );
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const payload = (await res.json()) as {
        data?: {
          surahs?: Array<{
            number: number;
            ayahs?: Array<{
              numberInSurah: number;
              text: string;
              juz?: number;
              hizbQuarter?: number;
            }>;
          }>;
        };
      };
      const surahs = payload.data?.surahs || [];
      if (surahs.length < 114) throw new Error('Incomplete edition');
      const items: EditionAyah[] = [];
      for (const surah of surahs) {
        for (const ayah of surah.ayahs || []) {
          items.push({
            s: surah.number,
            a: ayah.numberInSurah,
            t: String(ayah.text || '').replace(/^\uFEFF/, ''),
            ...(Number.isInteger(ayah.juz) ? { j: ayah.juz } : {}),
            ...(Number.isInteger(ayah.hizbQuarter) ? { h: ayah.hizbQuarter } : {}),
          });
        }
      }
      if (items.length < 6000) throw new Error('Incomplete verses');
      void writeEditionToDisk(edition, items);
      return buildEditionMap(items);
    } catch (err) {
      lastError = err;
      await sleep(500 * (attempt + 1));
    }
  }
  throw lastError instanceof Error ? lastError : new Error('EDITION_FETCH_FAILED');
}

async function loadQuranEdition(edition: string): Promise<EditionMap> {
  const cached = editionMemoryCache.get(edition);
  if (cached) return cached;
  const inflight = editionLoading.get(edition);
  if (inflight) return inflight;
  const task = (async () => {
    const fromDisk = await readEditionFromDisk(edition);
    if (fromDisk) {
      editionMemoryCache.set(edition, fromDisk);
      return fromDisk;
    }
    const fetched = await fetchWholeEdition(edition);
    editionMemoryCache.set(edition, fetched);
    return fetched;
  })().finally(() => {
    editionLoading.delete(edition);
  });
  editionLoading.set(edition, task);
  return task;
}

/* -------------------------------------------------------------------------- */
/*  Per-surah verse loading (exact timings + disk cache)                      */
/* -------------------------------------------------------------------------- */

const surahVersesCache = new Map<string, { timestamp: number; data: QuranVerse[] }>();

function versesDiskPath(reciterId: string, translationLang: string, surah: number): string {
  const safeLang = translationLang.replace(/[^a-z0-9._-]/gi, '_');
  return path.join(QURAN_CACHE_DIR, `verses_${reciterId}_${safeLang}_${String(surah).padStart(3, '0')}.json`);
}

function hasCompleteOfficialTiming(verses: QuranVerse[], expectedAyahs: number): boolean {
  if (!Array.isArray(verses) || verses.length !== expectedAyahs) return false;
  let previousStart = -1;
  let previousEnd = -1;
  for (let index = 0; index < verses.length; index += 1) {
    const verse = verses[index];
    const start = Number(verse.surahStartMs);
    const end = Number(verse.surahEndMs);
    if (
      verse.numberInSurah !== index + 1 ||
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      end <= start ||
      start < previousStart ||
      end < previousEnd
    ) return false;
    previousStart = start;
    previousEnd = end;
  }
  return true;
}

async function readCachedSurahVerses(
  reciterId: string,
  includeTranslation: boolean,
  translationLang: string,
  surah: number
): Promise<QuranVerse[] | null> {
  if (!includeTranslation) return null;
  try {
    const file = versesDiskPath(reciterId, translationLang, surah);
    const stat = await fsp.stat(file);
    if (Date.now() - stat.mtimeMs > VERSES_TTL_MS) return null;
    const parsed = JSON.parse(await fsp.readFile(file, 'utf8')) as {
      version?: number;
      exact?: boolean;
      verses?: QuranVerse[];
    };
    const expectedAyahs = SURAHS_CATALOG.find((item) => item.number === surah)?.numberOfAyahs ?? 0;
    if (
      parsed.version !== 3 ||
      !parsed.exact ||
      !Array.isArray(parsed.verses) ||
      !hasCompleteOfficialTiming(parsed.verses, expectedAyahs)
    ) return null;
    return parsed.verses;
  } catch {
    return null;
  }
}

async function writeCachedSurahVerses(
  reciterId: string,
  translationLang: string,
  surah: number,
  verses: QuranVerse[]
): Promise<void> {
  try {
    await fsp.mkdir(QURAN_CACHE_DIR, { recursive: true });
    const file = versesDiskPath(reciterId, translationLang, surah);
    const tmp = `${file}.${process.pid}.tmp`;
    await fsp.writeFile(tmp, JSON.stringify({ version: 3, exact: true, verses }), 'utf8');
    await fsp.rename(tmp, file);
  } catch {
    // Best-effort only
  }
}

function buildPlaceholderSurahVerses(
  surahParam: number,
  reciter: ReciterMeta,
  surahMeta: (typeof SURAHS_CATALOG)[number],
  proxiedSurahAudioUrl: string
): QuranVerse[] {
  let cursor = 0;
  return Array.from({ length: surahMeta.numberOfAyahs }, (_, i) => {
    const n = i + 1;
    const durationMs = 5500;
    const startMs = cursor;
    const endMs = startMs + durationMs;
    cursor = endMs;
    return {
      number: surahParam * 1000 + n,
      numberInSurah: n,
      surahNumber: surahParam,
      surahName: surahMeta.name,
      text: `${surahMeta.name} — الآية رقم ${n} (تعذر جلب النص الكامل، أعد المحاولة)`,
      translation: `Surah ${surahMeta.englishName}, Ayah ${n}`,
      audioUrl: proxiedSurahAudioUrl,
      surahAudioUrl: proxiedSurahAudioUrl,
      surahStartMs: startMs,
      surahEndMs: endMs,
      fallbackAudioUrl: reciter.everyAyahFolder
        ? buildEveryAyahUrl(reciter.everyAyahFolder, surahParam, n)
        : undefined,
      durationMs,
      startMs,
      endMs,
    };
  });
}

export interface LoadedSurahVerses {
  surah: (typeof SURAHS_CATALOG)[number];
  reciter: ReciterMeta;
  verses: QuranVerse[];
  surahAudioUrl: string;
  /** True when every ayah uses official millisecond timings from mp3quran. */
  exactTiming: boolean;
}

interface SurahTimings {
  timings: Map<number, { start: number; end: number }>;
  ayahZeroStart: number | null;
}

async function fetchSurahTimings(reciter: ReciterMeta, surah: number): Promise<SurahTimings> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const timingRes = await fetchWithTimeout(
        `https://www.mp3quran.net/api/v3/ayat_timing?surah=${surah}&read=${reciter.mp3QuranReadId}`,
        {},
        7000
      );
      if (timingRes.ok) {
        const timingJson = (await timingRes.json()) as Array<{
          ayah: number;
          start_time: number;
          end_time: number;
        }>;
        const map = new Map<number, { start: number; end: number }>();
        let ayahZeroStart: number | null = null;
        if (Array.isArray(timingJson)) {
          for (const row of timingJson) {
            if (row.ayah === 0) {
              ayahZeroStart = Math.max(0, Number(row.start_time || 0));
            } else if (row.ayah >= 1) {
              const st = Number(row.start_time);
              const en = Number(row.end_time);
              if (Number.isFinite(st) && Number.isFinite(en) && en > st) {
                map.set(Number(row.ayah), { start: st, end: en });
              }
            }
          }
        }
        if (map.size > 0) return { timings: map, ayahZeroStart };
      }
    } catch {
      // Retry below
    }
    await sleep(350 * (attempt + 1));
  }
  return { timings: new Map(), ayahZeroStart: null };
}

export async function loadFullSurahVerses(
  surahParam: number,
  reciterId: string,
  includeTranslation = true,
  rawTranslationLang = 'en.sahih'
): Promise<LoadedSurahVerses> {
  const safeSurah = Number.isInteger(surahParam) && surahParam >= 1 && surahParam <= 114 ? surahParam : 1;
  const surahMeta = SURAHS_CATALOG.find((s) => s.number === safeSurah) || SURAHS_CATALOG[0];
  const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
  const translationLang = /^[a-z]{2}\.[a-z0-9_-]{2,24}$/i.test(rawTranslationLang)
    ? rawTranslationLang
    : 'en.sahih';

  const cacheKey = `${safeSurah}:${reciter.id}:${includeTranslation}:${translationLang}`;
  const rawSurahAudioUrl = buildMp3QuranSurahUrl(reciter.mp3QuranBaseUrl, safeSurah);
  const proxiedSurahAudioUrl = `/api/proxy/audio?url=${encodeURIComponent(rawSurahAudioUrl)}`;

  const cached = surahVersesCache.get(cacheKey);
  if (cached && Date.now() - cached.timestamp < VERSES_TTL_MS) {
    return {
      surah: surahMeta,
      reciter,
      verses: cached.data,
      surahAudioUrl: proxiedSurahAudioUrl,
      exactTiming: true,
    };
  }

  const fromDisk = await readCachedSurahVerses(reciter.id, includeTranslation, translationLang, safeSurah);
  if (fromDisk) {
    surahVersesCache.set(cacheKey, { timestamp: Date.now(), data: fromDisk });
    return {
      surah: surahMeta,
      reciter,
      verses: fromDisk,
      surahAudioUrl: proxiedSurahAudioUrl,
      exactTiming: true,
    };
  }

  let fullSurahVerses: QuranVerse[] | null = null;
  let exactTiming = false;

  try {
    const [arabicEdition, translationEdition, timingData] = await Promise.all([
      loadQuranEdition('quran-uthmani'),
      includeTranslation ? loadQuranEdition(translationLang).catch(() => null) : Promise.resolve(null),
      fetchSurahTimings(reciter, safeSurah),
    ]);

    const arabicAyahs = arabicEdition.get(safeSurah) || [];
    const translationAyahs = translationEdition?.get(safeSurah) || [];
    const mp3QuranTimings = timingData.timings;
    const ayahZeroStart = timingData.ayahZeroStart;
    // Never mix official timestamps with estimated durations. A partial API response
    // is not an exact timeline and must not be cached or advertised as one.
    const useExact =
      arabicAyahs.length === surahMeta.numberOfAyahs &&
      mp3QuranTimings.size === arabicAyahs.length &&
      arabicAyahs.every((ayah) => {
        const timing = mp3QuranTimings.get(ayah.a);
        return Boolean(
          timing &&
          Number.isFinite(timing.start) &&
          Number.isFinite(timing.end) &&
          timing.start >= 0 &&
          timing.end > timing.start
        );
      });

    if (arabicAyahs.length > 0) {
      exactTiming = useExact;
      let timelineCursor = 0;
      let surahCursor = 0;

      fullSurahVerses = arabicAyahs
        .slice()
        .sort((a, b) => a.a - b.a)
        .map((ayah) => {
          const ayahNum = ayah.a;
          const exact = useExact ? mp3QuranTimings.get(ayahNum) : undefined;

          let surahStartMs: number;
          let surahEndMs: number;
          if (exact) {
            // The reciter's surah MP3 may open with a basmalah before ayah 1: the display for
            // ayah 1 then starts at ayah 0's official start so no intro is cut off.
            surahStartMs =
              ayahNum === 1 && ayahZeroStart !== null && ayahZeroStart < exact.start
                ? ayahZeroStart
                : exact.start;
            surahEndMs = exact.end;
            surahCursor = surahEndMs;
          } else {
            const est = estimateArabicDurationMs(ayah.t);
            surahStartMs = surahCursor;
            surahEndMs = surahCursor + est;
            surahCursor = surahEndMs;
          }

          const nextExact = useExact ? mp3QuranTimings.get(ayahNum + 1) : undefined;
          const continuousEndMs =
            nextExact && nextExact.start > surahEndMs && nextExact.start - surahEndMs < 2500
              ? nextExact.start
              : surahEndMs;

          const durationMs = Math.max(800, continuousEndMs - surahStartMs);
          const startMs = timelineCursor;
          const endMs = startMs + durationMs;
          timelineCursor = endMs;

          const fallbackEveryAyah = reciter.everyAyahFolder
            ? buildEveryAyahUrl(reciter.everyAyahFolder, safeSurah, ayahNum)
            : undefined;

          const translation = translationAyahs.find((x) => x.a === ayahNum)?.t;

          return {
            number: safeSurah * 1000 + ayahNum,
            numberInSurah: ayahNum,
            surahNumber: safeSurah,
            surahName: surahMeta.name,
            ...(ayah.j ? { juz: ayah.j } : {}),
            ...(ayah.h ? { hizb: Math.ceil(ayah.h / 4) } : {}),
            numberOfAyahs: surahMeta.numberOfAyahs,
            text: ayah.t,
            translation,
            audioUrl: proxiedSurahAudioUrl,
            surahAudioUrl: proxiedSurahAudioUrl,
            surahStartMs,
            surahEndMs: continuousEndMs,
            fallbackAudioUrl: fallbackEveryAyah,
            durationMs,
            startMs,
            endMs,
          } satisfies QuranVerse;
        });
    }
  } catch {
    // Fallback handled below
  }

  if (!fullSurahVerses) {
    fullSurahVerses =
      safeSurah === 1
        ? getFallbackFatihaWithTiming(reciter)
        : buildPlaceholderSurahVerses(safeSurah, reciter, surahMeta, proxiedSurahAudioUrl);
  }

  // Never cache approximate timings — a later retry should replace them with exact data.
  if (fullSurahVerses && exactTiming && hasCompleteOfficialTiming(fullSurahVerses, surahMeta.numberOfAyahs)) {
    surahVersesCache.set(cacheKey, { timestamp: Date.now(), data: fullSurahVerses });
    if (includeTranslation) void writeCachedSurahVerses(reciter.id, translationLang, safeSurah, fullSurahVerses);
  } else {
    // Do not let an incomplete or estimated timeline masquerade as verified timing.
    exactTiming = false;
  }

  return {
    surah: surahMeta,
    reciter,
    verses: fullSurahVerses,
    surahAudioUrl: proxiedSurahAudioUrl,
    exactTiming,
  };
}

export function sliceAndCalibrateVerses(
  fullSurahVerses: QuranVerse[],
  fromAyah: number,
  toAyah: number
): QuranVerse[] {
  const sliced = fullSurahVerses.filter(
    (v) => v.numberInSurah >= fromAyah && v.numberInSurah <= toAyah
  );
  let offset = 0;
  return sliced.map((v) => {
    const startMs = offset;
    const endMs = offset + v.durationMs;
    offset = endMs;
    return { ...v, startMs, endMs };
  });
}

export interface QuranSelectionSpec {
  mode: QuranSelectionMode;
  surahStart: number;
  surahEnd: number;
  fromAyah: number;
  toAyah: number;
  queue: Array<Pick<QuranQueueItem, 'surahNumber' | 'fromAyah' | 'toAyah'>>;
}

export function normalizeQuranSelection(raw: unknown): QuranSelectionSpec {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const modeSet: QuranSelectionMode[] = ['single', 'custom', 'multi', 'full-mushaf'];
  const mode = modeSet.includes(src.mode as QuranSelectionMode)
    ? (src.mode as QuranSelectionMode)
    : 'single';
  const clampSurah = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 114 ? n : fallback;
  };
  const surahStart = clampSurah(src.surahStart, 1);
  const surahEnd = Math.max(surahStart, clampSurah(src.surahEnd, surahStart));
  const meta = SURAHS_CATALOG.find((s) => s.number === surahStart) || SURAHS_CATALOG[0];
  const clampAyah = (v: unknown, fallback: number) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= meta.numberOfAyahs ? n : fallback;
  };
  const fromAyah = clampAyah(src.fromAyah, 1);
  const toAyah = Math.max(fromAyah, clampAyah(src.toAyah, meta.numberOfAyahs));
  const queueRaw = Array.isArray(src.queue) ? src.queue.slice(0, 200) : [];
  const queue = queueRaw
    .map((item) => {
      const it = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const s = clampSurah(it.surahNumber, 0);
      if (!s) return null;
      const m = SURAHS_CATALOG.find((x) => x.number === s) || SURAHS_CATALOG[0];
      const f = Math.max(1, Math.min(m.numberOfAyahs, Math.floor(Number(it.fromAyah) || 1)));
      const t = Math.max(f, Math.min(m.numberOfAyahs, Math.floor(Number(it.toAyah) || m.numberOfAyahs)));
      return { surahNumber: s, fromAyah: f, toAyah: t };
    })
    .filter((x): x is Pick<QuranQueueItem, 'surahNumber' | 'fromAyah' | 'toAyah'> => x !== null);
  return { mode, surahStart, surahEnd, fromAyah, toAyah, queue };
}

async function mapWithConcurrency<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
  return results;
}

export interface FullMushafData {
  verses: QuranVerse[];
  totalDurationMs: number;
  exactTiming: boolean;
  surahCount: number;
}

export async function loadFullMushafVerses(
  reciterId: string,
  translationLang: string
): Promise<FullMushafData> {
  const surahNumbers = SURAHS_CATALOG.map((s) => s.number);
  let loaded = await mapWithConcurrency(surahNumbers, 6, (s) =>
    loadFullSurahVerses(s, reciterId, true, translationLang)
  );

  // Any surah that missed official timings gets a slower sequential second chance.
  for (let pass = 0; pass < 2; pass++) {
    const failedIdx = loaded.map((x, i) => (x.exactTiming ? -1 : i)).filter((i) => i >= 0);
    if (failedIdx.length === 0) break;
    await sleep(700 * (pass + 1));
    for (const idx of failedIdx) {
      loaded[idx] = await loadFullSurahVerses(surahNumbers[idx], reciterId, true, translationLang);
    }
  }

  const flat = loaded.flatMap((x) => x.verses);
  const { verses, totalDurationMs } = recalibrateQuranTimeline(flat);
  return {
    verses,
    totalDurationMs,
    exactTiming: loaded.every((x) => x.exactTiming),
    surahCount: surahNumbers.length,
  };
}

export interface LoadedSelectionVerses {
  verses: QuranVerse[];
  exactTiming: boolean;
}

/**
 * Loads the exact timeline the studio preview shows for a selection, calibrated from t=0.
 */
export async function loadQuranSelectionVerses(
  selection: QuranSelectionSpec,
  reciterId: string,
  translationLang: string
): Promise<LoadedSelectionVerses> {
  if (selection.mode === 'single') {
    const loaded = await loadFullSurahVerses(selection.surahStart, reciterId, true, translationLang);
    return {
      verses: recalibrateQuranTimeline(
        sliceAndCalibrateVerses(loaded.verses, selection.fromAyah, selection.toAyah)
      ).verses,
      exactTiming: loaded.exactTiming,
    };
  }

  if (selection.mode === 'custom') {
    const queue = selection.queue.length
      ? selection.queue
      : [{ surahNumber: selection.surahStart, fromAyah: 1, toAyah: 999 }];
    const pieces: QuranVerse[] = [];
    let exact = true;
    for (const item of queue) {
      const loaded = await loadFullSurahVerses(item.surahNumber, reciterId, true, translationLang);
      exact = exact && loaded.exactTiming;
      const meta = loaded.surah;
      pieces.push(
        ...sliceAndCalibrateVerses(
          loaded.verses,
          Math.max(1, item.fromAyah),
          Math.max(item.fromAyah, Math.min(meta.numberOfAyahs, item.toAyah))
        )
      );
    }
    return { verses: recalibrateQuranTimeline(pieces).verses, exactTiming: exact };
  }

  const startS = selection.mode === 'full-mushaf' ? 1 : selection.surahStart;
  const endS = selection.mode === 'full-mushaf' ? 114 : selection.surahEnd;
  const surahNumbers: number[] = [];
  for (let s = startS; s <= endS; s++) surahNumbers.push(s);
  const loaded = await mapWithConcurrency(surahNumbers, 6, (s) =>
    loadFullSurahVerses(s, reciterId, true, translationLang)
  );
  return {
    verses: recalibrateQuranTimeline(loaded.flatMap((x) => x.verses)).verses,
    exactTiming: loaded.every((x) => x.exactTiming),
  };
}

export function resolveReciter(reciterId: string): ReciterMeta {
  return RECITERS.find((r) => r.id === reciterId) || RECITERS[0];
}

export function sanitizeTranslationLang(raw: unknown): string {
  const value = String(raw || '').trim();
  return /^[a-z]{2}\.[a-z0-9_-]{2,24}$/i.test(value) ? value : 'en.sahih';
}
