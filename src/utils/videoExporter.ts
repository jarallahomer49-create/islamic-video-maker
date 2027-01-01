import { FFmpeg } from '@ffmpeg/ffmpeg';
import { toBlobURL } from '@ffmpeg/util';
import type {
  BgLoopMode,
  ExportPartSummary,
  ExportProgressState,
  HadithSlide,
  MediaAsset,
  QuranVerse,
  SpeechSpeed,
  StudioMode,
  VideoStyleSettings,
} from '../types/studio';
import {
  calculateEtaSeconds,
  getResolutionDimensions,
  planChunkedRange,
  planExportGroups,
  planExportParts,
  type ExportFileGroup,
  type ExportLayout,
  type ExportPart,
} from './exportPlanner';
import { preloadStudioOverlayImages, renderStudioFrame } from './canvasRenderer';
import { getTranslationDir } from './i18n';
import { getBackgroundAtTime } from './timeline';

export interface ExportVideoParams {
  mode: StudioMode;
  verses: QuranVerse[];
  hadithSlides: HadithSlide[];
  totalDurationMs: number;
  style: VideoStyleSettings;
  quality: '1080p' | '720p';
  backgrounds: MediaAsset[];
  bgLoopMode: BgLoopMode;
  reciterName?: string;
  maleVoiceEdgeId?: string;
  maleVoiceStylePrompt?: string;
  speechSpeed?: SpeechSpeed;
  isArabicUi?: boolean;
  layout?: ExportLayout;
  onProgress: (state: ExportProgressState) => void;
  abortSignal: AbortSignal;
}

interface ExportWritableStream {
  write(data: Blob | Uint8Array): Promise<void>;
  close(): Promise<void>;
}

interface ExportDirectoryHandle {
  name: string;
  getFileHandle(
    name: string,
    options?: { create?: boolean }
  ): Promise<{ createWritable(): Promise<ExportWritableStream> }>;
}

interface QuranFastPlan {
  partVerses: QuranVerse[];
  surahNumber: number;
  audioUrl: string;
  audioStartMs: number;
  audioEndMs: number;
  audioDurMs: number;
  frameDurationsMs: number[];
}

function buildQuranFastPlanFor(
  part: ExportPart,
  mode: StudioMode,
  verses: QuranVerse[],
  totalDuration: number
): QuranFastPlan | null {
  if (mode !== 'quran' || verses.length === 0) return null;
  const partEnd = Math.min(part.endMs, totalDuration);
  const partVerses = verses.filter((v) => v.endMs > part.startMs && v.startMs < partEnd);
  if (partVerses.length === 0) return null;

  const first = partVerses[0];
  const last = partVerses[partVerses.length - 1];
  if (first.startMs !== part.startMs || last.endMs !== partEnd) return null;

  const surahNumber = first.surahNumber;
  const audioUrl = first.surahAudioUrl || first.audioUrl;
  if (!audioUrl) return null;
  if (partVerses.some((v) => v.surahNumber !== surahNumber)) return null;

  let prevStart = -Infinity;
  for (const v of partVerses) {
    if (typeof v.surahStartMs !== 'number' || typeof v.surahEndMs !== 'number') return null;
    if (!Number.isFinite(v.surahStartMs) || !Number.isFinite(v.surahEndMs)) return null;
    if (v.surahEndMs <= v.surahStartMs) return null;
    if (v.surahStartMs < prevStart) return null;
    if ((v.surahAudioUrl || v.audioUrl) !== audioUrl) return null;
    prevStart = v.surahStartMs;
  }

  const audioStartMs = first.surahStartMs as number;
  const audioEndMs = last.surahEndMs as number;
  if (!(audioEndMs > audioStartMs)) return null;

  const frameDurationsMs: number[] = [];
  for (let i = 0; i < partVerses.length; i++) {
    const curStart = partVerses[i].surahStartMs as number;
    const nextStart =
      i + 1 < partVerses.length ? (partVerses[i + 1].surahStartMs as number) : audioEndMs;
    const dur = nextStart - curStart;
    if (!(dur > 0)) return null;
    frameDurationsMs.push(dur);
  }

  const audioDurMs = audioEndMs - audioStartMs;
  const framesDurMs = frameDurationsMs.reduce((acc, d) => acc + d, 0);
  if (Math.abs(framesDurMs - audioDurMs) > 2) return null;

  return {
    partVerses,
    surahNumber,
    audioUrl,
    audioStartMs,
    audioEndMs,
    audioDurMs,
    frameDurationsMs,
  };
}

// Merging MP4s losslessly requires every part to be rendered by the per-surah fast path.
export function canMergeQuranParts(params: {
  mode: StudioMode;
  verses: QuranVerse[];
  totalDurationMs: number;
  parts: ExportPart[];
}): boolean {
  if (params.mode !== 'quran' || params.parts.length < 2) return false;
  const totalDuration = Math.max(1000, Math.round(params.totalDurationMs));
  return params.parts.every(
    (part) => buildQuranFastPlanFor(part, params.mode, params.verses, totalDuration) !== null
  );
}

const FFMPEG_CORE_BASES = [
  'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm',
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm',
];

const FFMPEG_LOAD_TIMEOUT_MS = 90_000;
const SEGMENT_CHUNK_MS = 180_000;
const MAX_CACHED_SURAH_BYTES = 400 * 1024 * 1024;
// Trailing short frame on the same image keeps the concat demuxer from dropping the last
// frame's real duration; output `-t` trims it back to the exact audio length.
const VFR_TAIL_EPS_SEC = 0.15;
const VIDEO_BG_FPS = 25;
// Same slight zoom the live preview applies to video backgrounds
const VIDEO_BG_ZOOM = 1.01;

let cachedFFmpeg: FFmpeg | null = null;
let ffmpegLoadPromise: Promise<FFmpeg> | null = null;

function withTimeout<T>(promise: Promise<T>, ms: number, message: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(message)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

async function loadFreshFFmpeg(): Promise<FFmpeg> {
  let lastError: unknown = null;
  for (const baseURL of FFMPEG_CORE_BASES) {
    const ffmpeg = new FFmpeg();
    try {
      const [coreURL, wasmURL] = await Promise.all([
        toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      ]);
      await withTimeout(
        ffmpeg.load({ coreURL, wasmURL }),
        FFMPEG_LOAD_TIMEOUT_MS,
        'FFmpeg load timeout'
      );
      return ffmpeg;
    } catch (err) {
      lastError = err;
      try {
        ffmpeg.terminate();
      } catch {
        // Ignore teardown errors of a half-initialized instance
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('FFmpeg unavailable');
}

async function getLoadedFFmpeg(): Promise<FFmpeg> {
  if (cachedFFmpeg && cachedFFmpeg.loaded) {
    return cachedFFmpeg;
  }
  if (!ffmpegLoadPromise) {
    ffmpegLoadPromise = loadFreshFFmpeg()
      .then((ffmpeg) => {
        cachedFFmpeg = ffmpeg;
        return ffmpeg;
      })
      .finally(() => {
        ffmpegLoadPromise = null;
      });
  }
  return ffmpegLoadPromise;
}

function resetFFmpegInstance(): void {
  if (cachedFFmpeg) {
    try {
      cachedFFmpeg.terminate();
    } catch {
      // Ignore terminate errors
    }
  }
  cachedFFmpeg = null;
}

async function loadImageElement(src: string): Promise<HTMLImageElement | null> {
  if (!src) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function canvasToJpegUint8Array(
  canvas: HTMLCanvasElement,
  quality = 0.92
): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', quality)
  );
  if (!blob) return new Uint8Array();
  return new Uint8Array(await blob.arrayBuffer());
}

async function canvasToPngUint8Array(canvas: HTMLCanvasElement): Promise<Uint8Array> {
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) return new Uint8Array();
  return new Uint8Array(await blob.arrayBuffer());
}

function isRealVideoAsset(asset: MediaAsset | null): asset is MediaAsset {
  return asset?.type === 'video' && Boolean(asset.url) && !asset.url.startsWith('procedural://');
}

/** Reads the real clip length, which `-ss` must stay inside when combined with `-stream_loop`. */
async function probeVideoDurationSec(bytes: Uint8Array): Promise<number> {
  const url = URL.createObjectURL(makeVideoBlob(bytes));
  const video = document.createElement('video');
  video.preload = 'metadata';
  try {
    return await withTimeout(
      new Promise<number>((resolve) => {
        video.onloadedmetadata = () =>
          resolve(Number.isFinite(video.duration) ? video.duration : 0);
        video.onerror = () => resolve(0);
        video.src = url;
      }),
      10_000,
      'Video metadata timeout'
    );
  } catch {
    return 0;
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

function toProxyOrLocalUrl(rawUrl: string): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('/')) return rawUrl;
  return `/api/proxy/audio?url=${encodeURIComponent(rawUrl)}`;
}

async function fetchAudioBytes(urls: string[]): Promise<Uint8Array | null> {
  for (const url of urls) {
    if (!url) continue;
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('json') || contentType.includes('html')) continue;
      const arr = new Uint8Array(await res.arrayBuffer());
      if (arr.byteLength > 1000) return arr;
    } catch {
      // Try the next candidate source
    }
  }
  return null;
}

async function pickExportDirectory(): Promise<ExportDirectoryHandle | null> {
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (options?: {
        mode?: 'readwrite';
      }) => Promise<ExportDirectoryHandle>;
    }
  ).showDirectoryPicker;
  if (typeof picker !== 'function') return null;
  try {
    return await picker({ mode: 'readwrite' });
  } catch {
    // Unsupported inside cross-origin frames or dismissed by the user — fall back to downloads
    return null;
  }
}

function makeVideoBlob(bytes: Uint8Array): Blob {
  return new Blob([bytes as BlobPart], { type: 'video/mp4' });
}

async function writeBytesToDirectory(
  directory: ExportDirectoryHandle,
  filename: string,
  bytes: Uint8Array
): Promise<void> {
  const handle = await directory.getFileHandle(filename, { create: true });
  const writable = await handle.createWritable();
  await writable.write(makeVideoBlob(bytes));
  await writable.close();
}

function triggerBrowserDownload(url: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

export async function runChunkedVideoExport(params: ExportVideoParams): Promise<void> {
  const {
    mode,
    verses,
    hadithSlides,
    totalDurationMs,
    style,
    quality,
    backgrounds,
    bgLoopMode,
    reciterName,
    maleVoiceEdgeId = 'ar-SA-HamedNeural',
    maleVoiceStylePrompt,
    speechSpeed = 'medium',
    onProgress,
    abortSignal,
  } = params;

  const startedAt = Date.now();
  const isArabicUi = params.isArabicUi !== false;
  const totalDuration = Math.max(1000, Math.round(totalDurationMs));
  const overlayImages = await preloadStudioOverlayImages(style.overlays || []);
  const translationDir = getTranslationDir(style.translationLang);
  const { width, height } = getResolutionDimensions(style.aspectRatio, quality);

  const layout: ExportLayout = params.layout ?? 'separate';
  const parts = planExportParts({ mode, verses, hadithSlides, totalDurationMs: totalDuration });
  const files = planExportGroups(parts, layout);
  const totalParts = Math.max(1, files.length);
  const multipart = files.length > 1;
  const completedParts: ExportPartSummary[] = [];
  let savedToFolder: string | null = null;
  let latestDownloadUrl: string | undefined;
  let latestDownloadFilename: string | undefined;

  const partLabel = (part: ExportPart) => (isArabicUi ? part.label : part.labelEn);
  const fileLabel = (file: ExportFileGroup) => (isArabicUi ? file.label : file.labelEn);

  const emitProgress = (
    status: ExportProgressState['status'],
    percent: number,
    message: string,
    extra: Partial<ExportProgressState> = {}
  ) => {
    const clampedPercent = Math.max(0, Math.min(100, Math.round(percent)));
    onProgress({
      status,
      percent: clampedPercent,
      currentChunk: 0,
      totalChunks: 1,
      etaSeconds: calculateEtaSeconds(clampedPercent, Date.now() - startedAt),
      message,
      totalParts,
      currentPart: 1,
      completedParts: completedParts.map((p) => ({ ...p })),
      savedToFolder,
      downloadUrl: latestDownloadUrl,
      downloadFilename: latestDownloadFilename,
      ...extra,
    });
  };

  const fail = (message: string) => {
    emitProgress('error', 0, message, { error: message, etaSeconds: null });
  };

  const globalPercent = (partIndex: number, insideFraction: number) => {
    const inside = Math.max(0, Math.min(1, insideFraction));
    return 4 + ((partIndex + inside) / Math.max(1, parts.length)) * 88;
  };

  if (parts.length === 0) {
    fail('لا توجد آيات أو أحاديث جاهزة للتصدير. اختر محتوى أولاً.');
    return;
  }

  // Ask for a destination folder before any long await so the click still counts as a user gesture.
  let directory: ExportDirectoryHandle | null = null;
  if (multipart) {
    directory = await pickExportDirectory();
    savedToFolder = directory ? directory.name : null;
  }

  emitProgress(
    'preparing',
    3,
    multipart
      ? `جاري تهيئة محرك التصدير لـ ${totalParts} ملف...`
      : 'جاري تهيئة محرك التصدير ومعالجة الأصول...',
    { currentPart: 1, currentPartLabel: fileLabel(files[0]) }
  );

  const imageCache = new Map<string, HTMLImageElement | null>();
  for (const bg of backgrounds) {
    if (bg.previewUrl) {
      imageCache.set(bg.id, await loadImageElement(bg.previewUrl));
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    fail('تعذر تهيئة مساحة الرسم لتصدير الفيديو.');
    return;
  }

  if (abortSignal.aborted) {
    emitProgress('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
    return;
  }

  let ffmpeg: FFmpeg;
  try {
    ffmpeg = await getLoadedFFmpeg();
  } catch {
    fail('تعذر تشغيل محرك معالجة الفيديو داخل المتصفح. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.');
    return;
  }

  if (abortSignal.aborted) {
    emitProgress('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
    return;
  }

  const onAbort = () => {
    // Terminating the worker is the only way to stop a long-running FFmpeg exec
    resetFFmpegInstance();
  };
  abortSignal.addEventListener('abort', onAbort, { once: true });

  // Cached surah MP3s inside the FFmpeg FS — one surah is kept at a time in the long-form path
  const cachedSurahFiles = new Map<string, string>();
  let cachedSurahBytes = 0;

  // Background MP4s inside the FFmpeg FS, keyed by URL so later slides reuse them
  const cachedBgVideos = new Map<string, { file: string; durationSec: number }>();

  const loadBackgroundVideo = async (asset: MediaAsset) => {
    const cached = cachedBgVideos.get(asset.url);
    if (cached) return cached;

    const bytes = await fetchAudioBytes(
      asset.url.startsWith('/')
        ? [asset.url]
        : [`/api/proxy/media?url=${encodeURIComponent(asset.url)}`, asset.url]
    );
    if (!bytes) throw new Error('NO_BG_VIDEO');

    // Probe before writeFile, which transfers the buffer to the FFmpeg worker
    const durationSec = (await probeVideoDurationSec(bytes)) || asset.durationSec || 0;
    const entry = { file: `bg_${cachedBgVideos.size}.mp4`, durationSec };
    await ffmpeg.writeFile(entry.file, bytes);
    cachedBgVideos.set(asset.url, entry);
    return entry;
  };

  const releaseCachedSurahs = async (keepUrl?: string) => {
    for (const [url, file] of Array.from(cachedSurahFiles.entries())) {
      if (keepUrl && url === keepUrl) continue;
      await ffmpeg.deleteFile(file).catch(() => {});
      cachedSurahFiles.delete(url);
    }
    if (!keepUrl) cachedSurahBytes = 0;
  };

  const buildQuranFastPlan = (part: ExportPart): QuranFastPlan | null =>
    buildQuranFastPlanFor(part, mode, verses, totalDuration);

  const renderQuranFastPart = async (
    part: ExportPart,
    partIndex: number,
    plan: QuranFastPlan,
    options?: {
      keepOutName?: string;
      messagePrefix?: string;
      currentPart?: number;
      currentPartLabel?: string;
    }
  ): Promise<Uint8Array> => {
    const label = partLabel(part);
    const prefix =
      options?.messagePrefix ??
      (multipart ? `[${partIndex + 1}/${totalParts}] ${label} — ` : '');
    const report = (inside: number, message: string) => {
      emitProgress('rendering', globalPercent(partIndex, inside), `${prefix}${message}`, {
        currentPart: options?.currentPart ?? partIndex + 1,
        currentPartLabel: options?.currentPartLabel ?? label,
        currentChunk: partIndex + 1,
        totalChunks: parts.length,
      });
    };

    const surahUrl = toProxyOrLocalUrl(plan.audioUrl);
    let surahFile = cachedSurahFiles.get(surahUrl);
    if (!surahFile) {
      report(0.02, 'جاري تنزيل التلاوة...');
      await releaseCachedSurahs();
      const arr = await fetchAudioBytes([
        surahUrl,
        plan.audioUrl.startsWith('/') ? '' : plan.audioUrl,
      ]);
      if (!arr) throw new Error('NO_AUDIO');
      surahFile = `surah_${plan.surahNumber}.mp3`;
      await ffmpeg.writeFile(surahFile, arr);
      cachedSurahFiles.set(surahUrl, surahFile);
      cachedSurahBytes = arr.byteLength;
    }

    const verseCount = plan.partVerses.length;
    const frameNames: string[] = [];
    const concatLines: string[] = [];

    for (let i = 0; i < verseCount; i++) {
      if (abortSignal.aborted) throw new Error('ABORTED');
      const v = plan.partVerses[i];
      const timeMs = v.startMs + 500;
      const bgInfo = getBackgroundAtTime(timeMs, backgrounds, bgLoopMode, totalDuration);
      const bgImg = bgInfo.asset ? imageCache.get(bgInfo.asset.id) || null : null;

      renderStudioFrame({
        ctx,
        width,
        height,
        timeMs,
        durationMs: totalDuration,
        localBgSec: bgInfo.localTimeSec,
        mode: 'quran',
        verse: v,
        hadithSlide: null,
        style,
        backgroundAsset: bgInfo.asset,
        bgImageElement: bgImg,
        crossfadeAlpha: bgInfo.crossfadeAlpha,
        reciterName,
        translationDir,
        overlayImages,
      });

      const jpegBytes = await canvasToJpegUint8Array(canvas);
      if (jpegBytes.byteLength === 0) throw new Error('FFMPEG_SEGMENT_FAILED');
      const imgName = `vf_${partIndex}_${i}.jpg`;
      await ffmpeg.writeFile(imgName, jpegBytes);
      frameNames.push(imgName);

      let frameDurSec = plan.frameDurationsMs[i] / 1000;
      if (i === verseCount - 1) {
        frameDurSec = Math.max(0.04, frameDurSec - VFR_TAIL_EPS_SEC);
      }
      concatLines.push(`file '${imgName}'`, `duration ${frameDurSec.toFixed(3)}`);

      if (i % 4 === 0 || i === verseCount - 1) {
        report(
          0.06 + 0.34 * ((i + 1) / verseCount),
          `جاري تجهيز صور الآيات (${i + 1}/${verseCount})...`
        );
      }
    }

    concatLines.push(
      `file '${frameNames[frameNames.length - 1]}'`,
      `duration ${VFR_TAIL_EPS_SEC.toFixed(3)}`
    );

    const listName = `vflist_${partIndex}.txt`;
    const outName = options?.keepOutName ?? `vfout_${partIndex}.mp4`;
    await ffmpeg.writeFile(listName, new TextEncoder().encode(concatLines.join('\n')));

    const audioStartSec = plan.audioStartMs / 1000;
    const audioDurSec = plan.audioDurMs / 1000;
    report(0.42, 'جاري ترميز الفيديو ودمج الصوت...');

    const exitCode = await ffmpeg.exec([
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listName,
      '-ss',
      audioStartSec.toFixed(3),
      '-t',
      audioDurSec.toFixed(3),
      '-i',
      surahFile,
      '-fps_mode',
      'vfr',
      '-c:v',
      'libx264',
      '-preset',
      'ultrafast',
      '-tune',
      'stillimage',
      '-crf',
      '30',
      '-pix_fmt',
      'yuv420p',
      '-g',
      '30',
      '-c:a',
      'aac',
      '-ac',
      '1',
      '-b:a',
      '80k',
      '-t',
      audioDurSec.toFixed(3),
      outName,
    ]);
    if (exitCode !== 0) throw new Error('FFMPEG_SEGMENT_FAILED');

    // Merged layouts keep the encoded part in the FFmpeg FS and join it after all parts finish.
    if (options?.keepOutName) {
      for (const name of [...frameNames, listName]) {
        await ffmpeg.deleteFile(name).catch(() => {});
      }
      return new Uint8Array(0);
    }

    const data = await ffmpeg.readFile(outName);
    const bytes =
      data instanceof Uint8Array ? new Uint8Array(data) : new TextEncoder().encode(String(data));

    for (const name of [...frameNames, listName, outName]) {
      await ffmpeg.deleteFile(name).catch(() => {});
    }

    if (bytes.byteLength < 1000) throw new Error('EMPTY_OUTPUT');
    return bytes;
  };

  const renderLegacyPart = async (part: ExportPart, partIndex: number): Promise<Uint8Array> => {
    const partStart = Math.max(0, Math.round(part.startMs));
    const partEnd = Math.min(totalDuration, Math.round(part.endMs));
    const chunks = planChunkedRange(partStart, partEnd, SEGMENT_CHUNK_MS);
    const chunksInPart = Math.max(1, chunks.length);
    const label = partLabel(part);
    const prefix = multipart ? `[${partIndex + 1}/${totalParts}] ${label} — ` : '';
    const cycleMs = verses.length > 0 ? verses[verses.length - 1].endMs : 0;
    const chunkFiles: string[] = [];
    // Stream-copy concat needs every segment to share frame rate and encoder settings
    const hasVideoBg = mode === 'hadith' && backgrounds.some((bg) => isRealVideoAsset(bg));

    for (let cIdx = 0; cIdx < chunks.length; cIdx++) {
      if (abortSignal.aborted) throw new Error('ABORTED');
      const chunk = chunks[cIdx];

      let itemsInChunk: Array<QuranVerse | HadithSlide>;
      if (mode === 'quran') {
        if (cycleMs > 0 && totalDuration > cycleMs) {
          const repeated: QuranVerse[] = [];
          const firstCycle = Math.floor(chunk.startMs / cycleMs);
          const lastCycle = Math.floor(Math.max(chunk.startMs, chunk.endMs - 1) / cycleMs);
          for (let cyc = firstCycle; cyc <= lastCycle; cyc++) {
            const offset = cyc * cycleMs;
            for (const v of verses) {
              const s = offset + v.startMs;
              const e = offset + v.endMs;
              if (e > chunk.startMs && s < chunk.endMs) {
                repeated.push({ ...v, startMs: s, endMs: e });
              }
            }
          }
          itemsInChunk = repeated;
        } else {
          itemsInChunk = verses.filter((v) => v.endMs > chunk.startMs && v.startMs < chunk.endMs);
        }
      } else {
        itemsInChunk = hadithSlides.filter((s) => s.endMs > chunk.startMs && s.startMs < chunk.endMs);
      }

      const segmentFiles: string[] = [];

      for (let i = 0; i < itemsInChunk.length; i++) {
        if (abortSignal.aborted) throw new Error('ABORTED');
        const item = itemsInChunk[i];
        const segStart = Math.max(chunk.startMs, item.startMs);
        const segEnd = Math.min(chunk.endMs, item.endMs);
        const segDurationSec = Math.max(0.8, (segEnd - segStart) / 1000);
        const offsetInsideItemSec = Math.max(0, (segStart - item.startMs) / 1000);

        const bgInfo = getBackgroundAtTime(segStart, backgrounds, bgLoopMode, totalDuration);
        const bgImg = bgInfo.asset ? imageCache.get(bgInfo.asset.id) || null : null;
        const videoAsset =
          mode === 'hadith' && isRealVideoAsset(bgInfo.asset) ? bgInfo.asset : null;
        const bgVideo = videoAsset ? await loadBackgroundVideo(videoAsset) : null;

        renderStudioFrame({
          ctx,
          width,
          height,
          transparentBackground: Boolean(bgVideo),
          timeMs: segStart + 500,
          durationMs: totalDuration,
          localBgSec: bgInfo.localTimeSec,
          mode,
          verse: mode === 'quran' ? (item as QuranVerse) : null,
          hadithSlide: mode === 'hadith' ? (item as HadithSlide) : null,
          style,
          backgroundAsset: bgInfo.asset,
          bgImageElement: bgImg,
          crossfadeAlpha: bgInfo.crossfadeAlpha,
          reciterName,
          translationDir,
          overlayImages,
        });

        const frameBytes = bgVideo
          ? await canvasToPngUint8Array(canvas)
          : await canvasToJpegUint8Array(canvas);
        if (frameBytes.byteLength === 0) throw new Error('FFMPEG_SEGMENT_FAILED');
        const imgName = `frame_${partIndex}_${cIdx}_${i}.${bgVideo ? 'png' : 'jpg'}`;
        const segOut = `seg_${partIndex}_${cIdx}_${i}.mp4`;
        await ffmpeg.writeFile(imgName, frameBytes);

        let actualAudioFile: string | null = null;
        let deleteAudioAfter = true;
        const inputSeekArgs: string[] = [];

        try {
          if (mode === 'quran') {
            const v = item as QuranVerse;
            const hasSurahSlice =
              Boolean(v.surahAudioUrl) &&
              typeof v.surahStartMs === 'number' &&
              typeof v.surahEndMs === 'number' &&
              v.surahEndMs > v.surahStartMs;

            if (hasSurahSlice) {
              const surahUrl = toProxyOrLocalUrl(v.surahAudioUrl as string);
              let localSurahFile = cachedSurahFiles.get(surahUrl);
              if (!localSurahFile) {
                const arr = await fetchAudioBytes([
                  surahUrl,
                  v.surahAudioUrl && !v.surahAudioUrl.startsWith('/') ? v.surahAudioUrl : '',
                ]);
                if (arr) {
                  localSurahFile = `surah_${v.surahNumber}.mp3`;
                  await ffmpeg.writeFile(localSurahFile, arr);
                  cachedSurahFiles.set(surahUrl, localSurahFile);
                  cachedSurahBytes += arr.byteLength;
                  if (cachedSurahBytes > MAX_CACHED_SURAH_BYTES) {
                    await releaseCachedSurahs(surahUrl);
                    cachedSurahBytes = arr.byteLength;
                  }
                }
              }
              if (localSurahFile) {
                actualAudioFile = localSurahFile;
                deleteAudioAfter = false;
                const sliceStartSec = Math.max(
                  0,
                  ((v.surahStartMs as number) + offsetInsideItemSec * 1000) / 1000
                );
                inputSeekArgs.push('-ss', sliceStartSec.toFixed(3), '-t', segDurationSec.toFixed(3));
              }
            }

            if (!actualAudioFile) {
              const candidates: string[] = [];
              if (v.fallbackAudioUrl) candidates.push(toProxyOrLocalUrl(v.fallbackAudioUrl));
              if (v.audioUrl) candidates.push(toProxyOrLocalUrl(v.audioUrl));
              const arr = await fetchAudioBytes(candidates);
              if (arr) {
                const fallbackName = `ayah_${partIndex}_${cIdx}_${i}.mp3`;
                await ffmpeg.writeFile(fallbackName, arr);
                actualAudioFile = fallbackName;
                if (offsetInsideItemSec > 0) {
                  inputSeekArgs.push('-ss', offsetInsideItemSec.toFixed(3));
                }
                if (segEnd < item.endMs) {
                  inputSeekArgs.push('-t', segDurationSec.toFixed(3));
                }
              }
            }
          } else {
            const slide = item as HadithSlide;
            let arr: Uint8Array | null = null;
            for (let attempt = 0; attempt < 2 && !arr; attempt++) {
              try {
                const ttsRes = await fetch('/api/tts/male', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    text: slide.spokenText || slide.text,
                    voice: maleVoiceEdgeId,
                    stylePrompt: maleVoiceStylePrompt,
                    speed: speechSpeed,
                  }),
                });
                const contentType = (ttsRes.headers.get('content-type') || '').toLowerCase();
                if (ttsRes.ok && (contentType.includes('audio') || contentType.includes('wav'))) {
                  const bytes = new Uint8Array(await ttsRes.arrayBuffer());
                  if (bytes.byteLength > 256) arr = bytes;
                }
              } catch {
                arr = null;
              }
            }
            if (arr) {
              actualAudioFile = `audio_${partIndex}_${cIdx}_${i}.mp3`;
              await ffmpeg.writeFile(actualAudioFile, arr);
              if (offsetInsideItemSec > 0) {
                inputSeekArgs.push('-ss', offsetInsideItemSec.toFixed(3));
              }
              if (segEnd < item.endMs) {
                inputSeekArgs.push('-t', segDurationSec.toFixed(3));
              }
            }
          }
        } catch {
          actualAudioFile = null;
        }

        if (!actualAudioFile) {
          await ffmpeg.deleteFile(imgName).catch(() => {});
          throw new Error(mode === 'quran' ? 'NO_AUDIO' : 'NO_AUDIO_TTS');
        }

        const segListName = `seglist_${partIndex}_${cIdx}_${i}.txt`;
        const frameHoldSec = Math.max(0.04, segDurationSec - VFR_TAIL_EPS_SEC);
        await ffmpeg.writeFile(
          segListName,
          new TextEncoder().encode(
            `file '${imgName}'\nduration ${frameHoldSec.toFixed(3)}\nfile '${imgName}'\nduration ${VFR_TAIL_EPS_SEC.toFixed(3)}\n`
          )
        );

        let videoInputArgs = ['-f', 'concat', '-safe', '0', '-i', segListName];
        let filterArgs: string[] = [];
        if (hasVideoBg && !bgVideo) {
          // Image slides beside video slides need an exact constant frame count
          videoInputArgs = ['-loop', '1', '-framerate', String(VIDEO_BG_FPS), '-i', imgName];
        }
        if (bgVideo) {
          const seekSec =
            bgVideo.durationSec > 0 ? bgInfo.localTimeSec % bgVideo.durationSec : 0;
          const scaleW = Math.ceil((width * VIDEO_BG_ZOOM) / 2) * 2;
          const scaleH = Math.ceil((height * VIDEO_BG_ZOOM) / 2) * 2;
          videoInputArgs = [
            '-stream_loop',
            '-1',
            '-ss',
            seekSec.toFixed(3),
            '-i',
            bgVideo.file,
            // Without -loop the single PNG ends at once and shortest=1 would cut the segment
            '-loop',
            '1',
            '-framerate',
            String(VIDEO_BG_FPS),
            '-i',
            imgName,
          ];
          filterArgs = [
            '-filter_complex',
            `[0:v]fps=${VIDEO_BG_FPS},scale=${scaleW}:${scaleH}:force_original_aspect_ratio=increase:force_divisible_by=2,` +
              `crop=${width}:${height},setsar=1[bg];[bg][1:v]overlay=0:0:shortest=1[v]`,
            '-map',
            '[v]',
            // Take the narration only, never the clip's own audio track
            '-map',
            '2:a:0',
          ];
        }

        const exitCode = await ffmpeg.exec([
          ...videoInputArgs,
          ...inputSeekArgs,
          '-i',
          actualAudioFile,
          ...filterArgs,
          ...(hasVideoBg ? ['-r', String(VIDEO_BG_FPS)] : ['-fps_mode', 'vfr']),
          '-c:v',
          'libx264',
          ...(hasVideoBg ? [] : ['-tune', 'stillimage']),
          '-preset',
          'ultrafast',
          '-crf',
          '30',
          '-pix_fmt',
          'yuv420p',
          '-g',
          '30',
          '-c:a',
          'aac',
          '-ac',
          '1',
          '-b:a',
          '80k',
          '-t',
          segDurationSec.toFixed(3),
          segOut,
        ]);
        if (exitCode !== 0) {
          throw new Error('FFMPEG_SEGMENT_FAILED');
        }
        if (deleteAudioAfter) {
          await ffmpeg.deleteFile(actualAudioFile).catch(() => {});
        }

        await ffmpeg.deleteFile(segListName).catch(() => {});
        await ffmpeg.deleteFile(imgName).catch(() => {});
        segmentFiles.push(segOut);

        const inside = (cIdx + (i + 1) / Math.max(1, itemsInChunk.length)) / chunksInPart;
        emitProgress(
          'rendering',
          globalPercent(partIndex, inside * 0.9),
          `${prefix}جاري معالجة المقطع ${i + 1} من ${itemsInChunk.length}...`,
          {
            currentPart: partIndex + 1,
            currentPartLabel: label,
            currentChunk: cIdx + 1,
            totalChunks: chunksInPart,
          }
        );
      }

      if (segmentFiles.length === 1) {
        chunkFiles.push(segmentFiles[0]);
      } else if (segmentFiles.length > 1) {
        const listTxt = segmentFiles.map((f) => `file '${f}'`).join('\n');
        const listName = `list_${partIndex}_${cIdx}.txt`;
        const chunkOut = `chunk_${partIndex}_${cIdx}.mp4`;
        await ffmpeg.writeFile(listName, new TextEncoder().encode(listTxt));
        const concatCode = await ffmpeg.exec([
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          listName,
          '-c',
          'copy',
          chunkOut,
        ]);
        if (concatCode !== 0) {
          throw new Error('FFMPEG_CONCAT_FAILED');
        }
        await ffmpeg.deleteFile(listName).catch(() => {});
        for (const sf of segmentFiles) {
          await ffmpeg.deleteFile(sf).catch(() => {});
        }
        chunkFiles.push(chunkOut);
      }
    }

    if (chunkFiles.length === 0) {
      throw new Error('EMPTY_TIMELINE');
    }

    let partFile = chunkFiles[0];
    if (chunkFiles.length > 1) {
      const masterList = chunkFiles.map((f) => `file '${f}'`).join('\n');
      const masterName = `master_${partIndex}.txt`;
      const partOut = `part_${partIndex}_final.mp4`;
      await ffmpeg.writeFile(masterName, new TextEncoder().encode(masterList));
      const masterCode = await ffmpeg.exec([
        '-f',
        'concat',
        '-safe',
        '0',
        '-i',
        masterName,
        '-c',
        'copy',
        partOut,
      ]);
      if (masterCode !== 0) {
        throw new Error('FFMPEG_CONCAT_FAILED');
      }
      await ffmpeg.deleteFile(masterName).catch(() => {});
      partFile = partOut;
    }

    const data = await ffmpeg.readFile(partFile);
    const bytes =
      data instanceof Uint8Array ? new Uint8Array(data) : new TextEncoder().encode(String(data));

    for (const cf of chunkFiles) {
      await ffmpeg.deleteFile(cf).catch(() => {});
    }
    if (partFile !== chunkFiles[0]) {
      await ffmpeg.deleteFile(partFile).catch(() => {});
    }
    if (cachedSurahBytes > MAX_CACHED_SURAH_BYTES) {
      await releaseCachedSurahs();
    }

    if (bytes.byteLength < 1000) throw new Error('EMPTY_OUTPUT');
    return bytes;
  };

  const readFFmpegFile = async (name: string): Promise<Uint8Array> => {
    const data = await ffmpeg.readFile(name);
    return data instanceof Uint8Array ? new Uint8Array(data) : new TextEncoder().encode(String(data));
  };

  const deliverExportFile = async (file: ExportFileGroup, fileIndex: number, partsConsumed: number, bytes: Uint8Array) => {
    const label = fileLabel(file);
    let savedToDir = false;
    if (directory) {
      try {
        await writeBytesToDirectory(directory, file.filename, bytes);
        savedToDir = true;
      } catch {
        // Folder removed or permission revoked — continue with automatic downloads
        directory = null;
        savedToFolder = null;
      }
    }

    if (!savedToDir) {
      const blob = makeVideoBlob(bytes);
      if (latestDownloadUrl) {
        URL.revokeObjectURL(latestDownloadUrl);
        latestDownloadUrl = undefined;
      }
      latestDownloadUrl = URL.createObjectURL(blob);
      latestDownloadFilename = file.filename;
      if (multipart) {
        triggerBrowserDownload(latestDownloadUrl, file.filename);
      }
    }

    completedParts.push({
      index: fileIndex + 1,
      label,
      filename: file.filename,
      savedToFolder: savedToDir,
    });

    if (fileIndex < files.length - 1) {
      emitProgress(
        'rendering',
        globalPercent(partsConsumed, 0),
        savedToDir
          ? `تم حفظ ${file.filename} — جاري الانتقال للملف التالي...`
          : `تم تصدير ${file.filename} — جاري الانتقال للملف التالي...`,
        {
          currentPart: fileIndex + 2,
          currentPartLabel: fileLabel(files[fileIndex + 1]),
          currentChunk: partsConsumed,
          totalChunks: parts.length,
        }
      );
    }
  };

  try {
    const mergeLayout = layout !== 'separate';
    let partsConsumed = 0;

    for (let fileIndex = 0; fileIndex < files.length; fileIndex++) {
      if (abortSignal.aborted) throw new Error('ABORTED');
      const file = files[fileIndex];

      if (!mergeLayout) {
        const part = file.parts[0];
        const label = partLabel(part);

        if (multipart) {
          emitProgress(
            'rendering',
            globalPercent(fileIndex, 0),
            `[${fileIndex + 1}/${totalParts}] ${label} — جاري البدء...`,
            {
              currentPart: fileIndex + 1,
              currentPartLabel: label,
              currentChunk: fileIndex + 1,
              totalChunks: totalParts,
            }
          );
        }

        const fastPlan = mode === 'quran' ? buildQuranFastPlan(part) : null;
        const bytes: Uint8Array = fastPlan
          ? await renderQuranFastPart(part, fileIndex, fastPlan)
          : await renderLegacyPart(part, fileIndex);

        if (abortSignal.aborted) throw new Error('ABORTED');
        partsConsumed = fileIndex + 1;
        await deliverExportFile(file, fileIndex, partsConsumed, bytes);
        continue;
      }

      // Merged layout: render each surah part to its own MP4 in the FFmpeg FS, then join
      // them with a stream copy so no re-encoding is needed.
      const tempNames: string[] = [];
      for (let j = 0; j < file.parts.length; j++) {
        if (abortSignal.aborted) throw new Error('ABORTED');
        const part = file.parts[j];
        const label = partLabel(part);
        const fastPlan = buildQuranFastPlan(part);
        if (!fastPlan) throw new Error('MERGE_UNSUPPORTED');
        const outName = `merge_${fileIndex}_${j}.mp4`;
        await renderQuranFastPart(part, partsConsumed, fastPlan, {
          keepOutName: outName,
          messagePrefix: `[${fileIndex + 1}/${totalParts}] ${label} — `,
          currentPart: fileIndex + 1,
          currentPartLabel: fileLabel(file),
        });
        tempNames.push(outName);
        partsConsumed += 1;
      }

      let bytes: Uint8Array;
      if (tempNames.length === 1) {
        bytes = await readFFmpegFile(tempNames[0]);
        await ffmpeg.deleteFile(tempNames[0]).catch(() => {});
      } else {
        const listName = `merge_list_${fileIndex}.txt`;
        await ffmpeg.writeFile(
          listName,
          new TextEncoder().encode(tempNames.map((name) => `file '${name}'`).join('\n'))
        );
        const mergedName = `merge_out_${fileIndex}.mp4`;
        emitProgress(
          'rendering',
          globalPercent(Math.max(0, partsConsumed - 1), 0.96),
          `[${fileIndex + 1}/${totalParts}] ${fileLabel(file)} — جاري دمج ${tempNames.length} سورة في ملف واحد...`,
          { currentPart: fileIndex + 1, currentPartLabel: fileLabel(file) }
        );
        const mergeCode = await ffmpeg.exec([
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          listName,
          '-c',
          'copy',
          mergedName,
        ]);
        if (mergeCode !== 0) throw new Error('MERGE_FAILED');
        bytes = await readFFmpegFile(mergedName);
        for (const name of [...tempNames, listName, mergedName]) {
          await ffmpeg.deleteFile(name).catch(() => {});
        }
      }

      if (abortSignal.aborted) throw new Error('ABORTED');
      if (bytes.byteLength < 1000) throw new Error('EMPTY_OUTPUT');
      await deliverExportFile(file, fileIndex, partsConsumed, bytes);
      bytes = new Uint8Array(0);
    }

    if (multipart) {
      const savedInFolder = completedParts.some((p) => p.savedToFolder);
      const doneMessage = savedInFolder
        ? `اكتمل التصدير: تم حفظ ${completedParts.length} ملف MP4 في المجلد «${savedToFolder}».`
        : `اكتمل التصدير: ${completedParts.length} ملف MP4 جاهز — تم تنزيل كل ملف عند اكتماله.`;
      emitProgress('completed', 100, doneMessage, {
        etaSeconds: 0,
        currentPart: totalParts,
        currentChunk: totalParts,
        totalChunks: totalParts,
      });
    } else {
      emitProgress('completed', 100, 'اكتمل إنشاء الفيديو بنجاح! جاهز للتحميل بصيغة MP4.', {
        etaSeconds: 0,
        currentPart: 1,
        currentPartLabel: fileLabel(files[0]),
        currentChunk: 1,
        totalChunks: 1,
      });
    }
  } catch (err) {
    if (abortSignal.aborted || (err instanceof Error && err.message === 'ABORTED')) {
      emitProgress('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
      return;
    }
    if (err instanceof Error && err.message === 'NO_AUDIO') {
      fail('تعذر تحميل صوت التلاوة. تحقق من الاتصال بالإنترنت ثم أعد المحاولة.');
      return;
    }
    if (err instanceof Error && err.message === 'NO_AUDIO_TTS') {
      fail('تعذر توليد صوت الراوي لهذا الحديث. أعد المحاولة بعد لحظات.');
      return;
    }
    if (err instanceof Error && err.message === 'NO_BG_VIDEO') {
      fail('تعذر تحميل فيديو الخلفية. تحقق من الاتصال أو اختر خلفية أخرى ثم أعد المحاولة.');
      return;
    }
    if (err instanceof Error && err.message === 'EMPTY_TIMELINE') {
      fail('لا توجد آيات أو أحاديث جاهزة للتصدير. اختر محتوى أولاً.');
      return;
    }
    if (
      err instanceof Error &&
      (err.message === 'FFMPEG_SEGMENT_FAILED' || err.message === 'FFMPEG_CONCAT_FAILED')
    ) {
      resetFFmpegInstance();
      fail('تعذر معالجة أحد مقاطع الفيديو. أعد المحاولة بدقة أقل (720p) إن استمرت المشكلة.');
      return;
    }
    if (err instanceof Error && err.message === 'EMPTY_OUTPUT') {
      resetFFmpegInstance();
      fail('لم يتم إنشاء ملف الفيديو. أعد المحاولة.');
      return;
    }
    if (
      err instanceof Error &&
      (err.message === 'MERGE_FAILED' || err.message === 'MERGE_UNSUPPORTED')
    ) {
      resetFFmpegInstance();
      fail('تعذر دمج السور في ملف واحد. اختر «ملفات مدمجة» أو «ملف مستقل لكل سورة» وأعد المحاولة.');
      return;
    }
    resetFFmpegInstance();
    fail('تعذر إكمال عملية التصدير. أعد المحاولة.');
  } finally {
    abortSignal.removeEventListener('abort', onAbort);
    cachedSurahFiles.clear();
    // The FFmpeg instance outlives this export, so free the videos it holds
    for (const { file } of cachedBgVideos.values()) {
      await ffmpeg.deleteFile(file).catch(() => {});
    }
    cachedBgVideos.clear();
  }
}
