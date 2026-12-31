import fs from 'fs';
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { spawn, type ChildProcess } from 'child_process';
import ffmpegStaticPath from 'ffmpeg-static';
import { buildMp3QuranSurahUrl } from '../data/quranCatalog.ts';
import type {
  BgLoopMode,
  MediaAsset,
  QuranRepeatMode,
  QuranSelectionMode,
  QuranVerse,
  VideoStyleSettings,
} from '../types/studio.ts';
import type {
  NativeExportCapabilities,
  NativeExportFileInfo,
  NativeExportJobStatus,
  NativeQuranExportRequest,
} from '../types/export.ts';
import {
  MAX_SUPPORTED_DURATION_MS,
  calculateEtaSeconds,
  getResolutionDimensions,
  planExportGroups,
  planExportParts,
  type ExportLayout,
  type ExportPart,
} from '../utils/exportPlanner.ts';
import { renderStudioFrame } from '../utils/canvasRenderer.ts';
import { getTranslationDir } from '../utils/i18n.ts';
import { getBackgroundAtTime } from '../utils/timeline.ts';
import {
  loadQuranSelectionVerses,
  normalizeQuranSelection,
  resolveReciter,
  sanitizeTranslationLang,
} from './quranData.ts';

type CanvasModule = typeof import('@napi-rs/canvas');
type CanvasImage = Awaited<ReturnType<CanvasModule['loadImage']>>;

const FONT_FILES: Array<[string, string]> = [
  ['AmiriQuran-Regular.ttf', 'Amiri Quran'],
  ['Amiri-Regular.ttf', 'Amiri'],
  ['Amiri-Bold.ttf', 'Amiri'],
  ['ScheherazadeNew-Regular.ttf', 'Scheherazade New'],
  ['ScheherazadeNew-Bold.ttf', 'Scheherazade New'],
  ['ReemKufi-Regular.ttf', 'Reem Kufi'],
  ['ArefRuqaa-Regular.ttf', 'Aref Ruqaa'],
  ['ArefRuqaa-Bold.ttf', 'Aref Ruqaa'],
  ['Cairo-400.ttf', 'Cairo'],
  ['Cairo-500.ttf', 'Cairo'],
  ['Cairo-600.ttf', 'Cairo'],
  ['Cairo-700.ttf', 'Cairo'],
  ['Tajawal-400.ttf', 'Tajawal'],
  ['Tajawal-500.ttf', 'Tajawal'],
  ['Tajawal-700.ttf', 'Tajawal'],
];

const ALLOWED_BG_HOSTS = new Set([
  'cdn.pixabay.com',
  'pixabay.com',
  'vod-progressive.akamaized.net',
  'i.vimeocdn.com',
]);
const ALLOWED_FONTS = new Set([
  'Amiri Quran',
  'Amiri',
  'Scheherazade New',
  'Reem Kufi',
  'Aref Ruqaa',
  'Cairo',
  'Tajawal',
]);
const ALLOWED_RATIOS = new Set(['9:16', '16:9', '1:1', '4:5', '4:3', '3:4', '21:9', '2:3']);
const ALLOWED_LAYOUTS: ExportLayout[] = ['separate', 'grouped', 'single'];
const ALLOWED_LOOP_MODES: BgLoopMode[] = ['auto-rotate', 'full-continuous', 'auto-extend', 'single-hold'];
const ALLOWED_QUEUE_MODES: QuranSelectionMode[] = ['single', 'custom', 'multi', 'full-mushaf'];
const ALLOWED_REPEAT_MODES: QuranRepeatMode[] = ['count', 'duration'];

const VFR_TAIL_EPS_SEC = 0.15;
// Still-image frames are transcoded once here; 74 keeps text crisp while cutting temp I/O.
const JPEG_QUALITY = 74;
const JOB_TTL_MS = 4 * 60 * 60 * 1000;
const MAX_BLOCK_CONCURRENCY = 3;
// Aggressive-but-clean H.264 settings: these are essentially static graphics, so a high CRF
// keeps text perfectly legible while shrinking the Mushaf export from ~4 GB to a fraction.
const VIDEO_CRF = '32';
const VIDEO_PRESET = 'veryfast';
const AUDIO_BITRATE = '80k';

export class ExportRequestError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

export interface ExporterOptions {
  projectRoot: string;
  workRoot: string;
  ffmpegPath?: string;
}

// Bundled static ffmpeg (from `ffmpeg-static`) so the native export engine works on machines
// that do not have ffmpeg installed globally. Explicit option/env always wins.
const bundledFfmpegPath: string | null =
  typeof ffmpegStaticPath === 'string' && ffmpegStaticPath ? ffmpegStaticPath : null;

function ffmpegBin(opts?: { ffmpegPath?: string }): string {
  return opts?.ffmpegPath || process.env.FFMPEG_PATH || bundledFfmpegPath || 'ffmpeg';
}

/* -------------------------------------------------------------------------- */
/*  Capability detection                                                      */
/* -------------------------------------------------------------------------- */

let capabilityPromise: Promise<NativeExportCapabilities> | null = null;
let canvasModulePromise: Promise<CanvasModule | null> | null = null;

function getCanvasModule(): Promise<CanvasModule | null> {
  if (!canvasModulePromise) {
    canvasModulePromise = import('@napi-rs/canvas')
      .then((mod) => (mod as unknown as CanvasModule) ?? null)
      .catch(() => null);
  }
  return canvasModulePromise;
}

function probeFfmpeg(bin: string): Promise<string | null> {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value: string | null) => {
      if (done) return;
      done = true;
      resolve(value);
    };
    try {
      const child = spawn(bin, ['-version'], { stdio: ['ignore', 'pipe', 'ignore'] });
      let out = '';
      const timer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
        finish(null);
      }, 5000);
      child.stdout.on('data', (d) => {
        out += String(d);
        if (out.length > 400) out = out.slice(0, 400);
      });
      child.on('error', () => {
        clearTimeout(timer);
        finish(null);
      });
      child.on('close', (code) => {
        clearTimeout(timer);
        if (code === 0) {
          const firstLine = out.split('\n')[0]?.trim() || 'ffmpeg';
          finish(firstLine.replace(/^ffmpeg version\s+/i, '').slice(0, 80));
        } else {
          finish(null);
        }
      });
    } catch {
      finish(null);
    }
  });
}

// Serverless platforms freeze the function right after the HTTP response and recycle
// instances, so a long-running background export job can never finish there. Reporting
// `native: false` makes the client fall back to the in-browser FFmpeg exporter instead of
// starting a job that would freeze and then expire (JOB_EXPIRED).
const IS_SERVERLESS =
  Boolean(process.env.VERCEL) ||
  Boolean(process.env.VERCEL_ENV) ||
  Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME) ||
  Boolean(process.env.NETLIFY);

export function getQuranExportCapabilities(): Promise<NativeExportCapabilities> {
  if (!capabilityPromise) {
    capabilityPromise = (async () => {
      if (IS_SERVERLESS) {
        // On serverless hosts the heavy render is offloaded to a background GitHub Actions
        // runner instead (see src/server/githubActions.ts). It is only available when the
        // GitHub credentials/repository are provided through environment variables.
        const remoteReady =
          Boolean((process.env.GH_TOKEN || process.env.GITHUB_TOKEN || '').trim()) &&
          Boolean((process.env.GH_REPO || process.env.GITHUB_REPOSITORY || '').trim());
        return {
          native: false,
          canvas: false,
          maxSingleDurationMs: MAX_SUPPORTED_DURATION_MS,
          remote: remoteReady,
          reason: remoteReady ? 'serverless-github-actions' : 'serverless',
        };
      }
      const [ffmpegVersion, canvasMod] = await Promise.all([
        probeFfmpeg(ffmpegBin()),
        getCanvasModule(),
      ]);
      const canvasOk = Boolean(canvasMod && typeof canvasMod.createCanvas === 'function');
      const native = Boolean(ffmpegVersion && canvasOk);
      return {
        native,
        ffmpeg: ffmpegVersion || undefined,
        canvas: canvasOk,
        maxSingleDurationMs: MAX_SUPPORTED_DURATION_MS,
        reason: native
          ? undefined
          : !ffmpegVersion
          ? 'ffmpeg-missing'
          : 'canvas-missing',
      };
    })();
  }
  return capabilityPromise;
}

export function isNativeExportAvailable(): Promise<boolean> {
  return getQuranExportCapabilities().then((c) => c.native);
}

/* -------------------------------------------------------------------------- */
/*  Fonts + images                                                            */
/* -------------------------------------------------------------------------- */

let fontsRegisteredRoot: string | null = null;

function ensureFonts(canvasMod: CanvasModule, projectRoot: string): void {
  if (fontsRegisteredRoot) return;
  const fontDir = path.join(projectRoot, 'public', 'fonts');
  for (const [file, family] of FONT_FILES) {
    const full = path.join(fontDir, file);
    if (fs.existsSync(full)) {
      try {
        canvasMod.GlobalFonts.registerFromPath(full, family);
      } catch {
        // A missing weight should never halt the export
      }
    }
  }
  fontsRegisteredRoot = projectRoot;
}

class BackgroundImageStore {
  private cache = new Map<string, CanvasImage | null>();
  private canvasMod: CanvasModule;
  private projectRoot: string;
  private maxEntries = 16;

  constructor(canvasMod: CanvasModule, projectRoot: string) {
    this.canvasMod = canvasMod;
    this.projectRoot = projectRoot;
  }

  private resolveLocalFile(rawPath: string): string | null {
    if (!rawPath.startsWith('/')) return null;
    let clean = rawPath.split('?')[0].split('#')[0];
    try {
      clean = decodeURIComponent(clean);
    } catch {
      // keep raw
    }
    if (clean.includes('\0')) return null;
    const root = path.resolve(this.projectRoot);
    const candidates = [
      path.join(root, clean),
      path.join(root, 'public', clean),
      path.join(root, 'dist', clean),
    ];
    for (const candidate of candidates) {
      const resolved = path.resolve(candidate);
      if (!resolved.startsWith(root + path.sep) && resolved !== root) continue;
      if (fs.existsSync(resolved) && fs.statSync(resolved).isFile()) return resolved;
    }
    return null;
  }

  private resolveRemoteUrl(asset: MediaAsset): string | null {
    const sources = [asset.previewUrl, asset.url].filter(Boolean);
    for (const src of sources) {
      if (!src) continue;
      let candidate = src;
      if (src.startsWith('/api/proxy/media')) {
        try {
          const parsed = new URL(src, 'http://localhost');
          candidate = parsed.searchParams.get('url') || '';
        } catch {
          candidate = '';
        }
      }
      if (!candidate.startsWith('https://')) continue;
      try {
        const parsed = new URL(candidate);
        if (!ALLOWED_BG_HOSTS.has(parsed.hostname.toLowerCase())) continue;
        return parsed.toString();
      } catch {
        // ignore
      }
    }
    return null;
  }

  private async fetchRemote(url: string): Promise<CanvasImage | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const res = await fetch(url, {
  signal: controller.signal,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Referer': 'https://pixabay.com',
  },
});
      if (!res.ok) return null;
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('json') || contentType.includes('html')) return null;
      const arr = new Uint8Array(await res.arrayBuffer());
      if (arr.byteLength < 500 || arr.byteLength > 15 * 1024 * 1024) return null;
      return await this.canvasMod.loadImage(Buffer.from(arr));
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  async get(asset: MediaAsset | null): Promise<CanvasImage | null> {
    if (!asset) return null;
    const key = `${asset.id}|${asset.previewUrl}|${asset.url}`;
    if (this.cache.has(key)) {
      const existing = this.cache.get(key) ?? null;
      this.cache.delete(key);
      this.cache.set(key, existing);
      return existing;
    }

    let image: CanvasImage | null = null;
    try {
      const local = this.resolveLocalFile(asset.previewUrl || '');
      if (local) {
        image = await this.canvasMod.loadImage(local);
      } else {
        const remote = this.resolveRemoteUrl(asset);
        if (remote) image = await this.fetchRemote(remote);
      }
    } catch {
      image = null;
    }

    this.cache.set(key, image);
    while (this.cache.size > this.maxEntries) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) break;
      this.cache.delete(oldest);
    }
    return image;
  }
}

/* -------------------------------------------------------------------------- */
/*  Request validation                                                        */
/* -------------------------------------------------------------------------- */

function safeString(value: unknown, maxLength: number): string {
  return typeof value === 'string' ? value.slice(0, maxLength) : '';
}

function safeBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function safeHex(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

function sanitizeStyle(raw: unknown): VideoStyleSettings {
  const src = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const fontFamily =
    typeof src.fontFamily === 'string' && ALLOWED_FONTS.has(src.fontFamily) ? src.fontFamily : 'Amiri Quran';
  const ratio =
    typeof src.aspectRatio === 'string' && ALLOWED_RATIOS.has(src.aspectRatio)
      ? (src.aspectRatio as VideoStyleSettings['aspectRatio'])
      : '16:9';
  const position = ['top', 'center', 'bottom'].includes(String(src.position))
    ? (src.position as VideoStyleSettings['position'])
    : 'center';
  const fontNum = Number(src.fontSize);
  return {
    fontFamily,
    fontSize: Number.isFinite(fontNum) ? Math.max(26, Math.min(72, Math.round(fontNum))) : 44,
    textColor: safeHex(src.textColor, '#FFFFFF'),
    metaTextColor: safeHex(src.metaTextColor, '#E7C873'),
    translationColor: safeHex(src.translationColor, '#F4F1EA'),
    shadowEnabled: safeBool(src.shadowEnabled, true),
    strokeEnabled: safeBool(src.strokeEnabled, false),
    position,
    overlayDarkness: Number.isFinite(Number(src.overlayDarkness))
      ? Math.max(0, Math.min(80, Math.round(Number(src.overlayDarkness))))
      : 28,
    showCornerMeta: safeBool(src.showCornerMeta, true),
    showReciterName: safeBool(src.showReciterName, true),
    showTranslation: safeBool(src.showTranslation, false),
    translationLang: sanitizeTranslationLang(src.translationLang),
    aspectRatio: ratio,
  };
}

function sanitizeBackgrounds(raw: unknown): MediaAsset[] {
  if (!Array.isArray(raw)) return [];
  const out: MediaAsset[] = [];
  for (const item of raw.slice(0, 200)) {
    if (!item || typeof item !== 'object') continue;
    const src = item as Record<string, unknown>;
    const id = safeString(src.id, 120);
    const previewUrl = safeString(src.previewUrl, 1500);
    if (!id || !previewUrl) continue;
    const type = src.type === 'image' ? 'image' : 'video';
    const duration = Number(src.durationSec);
    out.push({
      id,
      type,
      category: 'nature',
      title: safeString(src.title, 160) || id,
      url: safeString(src.url, 1500),
      previewUrl,
      durationSec: Number.isFinite(duration) ? Math.max(5, Math.min(600, duration)) : 30,
      source: src.source === 'studio' || src.source === 'procedural' ? src.source : 'pixabay',
    });
  }
  return out;
}

function sanitizeRequest(raw: unknown): {
  request: NativeQuranExportRequest;
  selection: ReturnType<typeof normalizeQuranSelection>;
  repeatMode: QuranRepeatMode;
  repeatCount: number;
  targetMinutes: number;
} {
  const body = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const layout = ALLOWED_LAYOUTS.includes(body.layout as ExportLayout)
    ? (body.layout as ExportLayout)
    : 'separate';
  const quality = body.quality === '720p' ? '720p' : '1080p';
  const style = sanitizeStyle(body.style);
  const reciter = resolveReciter(safeString(body.reciterId, 60));
  const selectionRaw = (body.selection && typeof body.selection === 'object'
    ? body.selection
    : {}) as Record<string, unknown>;
  const selection = normalizeQuranSelection(selectionRaw);
  const mode = ALLOWED_QUEUE_MODES.includes(selectionRaw.mode as QuranSelectionMode)
    ? (selectionRaw.mode as QuranSelectionMode)
    : 'single';
  selection.mode = mode;
  const repeatMode = ALLOWED_REPEAT_MODES.includes(selectionRaw.repeatMode as QuranRepeatMode)
    ? (selectionRaw.repeatMode as QuranRepeatMode)
    : 'count';
  const repeatCount = Math.max(1, Math.min(200, Math.floor(Number(selectionRaw.repeatCount) || 1)));
  const targetMinutes = Math.max(0, Math.min(1440, Math.round(Number(selectionRaw.targetMinutes) || 0)));
  const bgLoopMode = ALLOWED_LOOP_MODES.includes(body.bgLoopMode as BgLoopMode)
    ? (body.bgLoopMode as BgLoopMode)
    : 'auto-rotate';
  const reciterName = safeString(body.reciterName, 120) || reciter.name;
  const backgrounds = sanitizeBackgrounds(body.backgrounds);

  const request: NativeQuranExportRequest = {
    quality,
    layout,
    style,
    reciterId: reciter.id,
    reciterName,
    selection: {
      mode,
      surahStart: selection.surahStart,
      surahEnd: selection.surahEnd,
      fromAyah: selection.fromAyah,
      toAyah: selection.toAyah,
      queue: selection.queue,
      repeatMode,
      repeatCount,
      targetMinutes,
    },
    backgrounds,
    bgLoopMode,
  };
  return { request, selection, repeatMode, repeatCount, targetMinutes };
}

/**
 * Validates and normalises a raw export body into a clean `NativeQuranExportRequest`.
 * Used by the cloud (GitHub Actions) route before forwarding the request to the runner.
 */
export function buildQuranExportRequest(raw: unknown): NativeQuranExportRequest {
  return sanitizeRequest(raw).request;
}

/* -------------------------------------------------------------------------- */
/*  Timeline → segments → blocks                                              */
/* -------------------------------------------------------------------------- */

interface Seg {
  verse: QuranVerse;
  /** Global timeline start (used for background scheduling). */
  timeMs: number;
  durMs: number;
  audioSurah: number;
  audioStartMs: number;
}

interface Block {
  id: number;
  surahNumber: number;
  surahName: string;
  audioStartMs: number;
  audioDurMs: number;
  segs: Seg[];
  partIndex: number;
}

function buildSegmentsForPart(
  part: ExportPart,
  verses: QuranVerse[],
  baseMs: number,
  totalMs: number
): Seg[] {
  const start = Math.max(0, part.startMs);
  const end = Math.min(totalMs, part.endMs);
  const segs: Seg[] = [];
  if (end <= start) return segs;

  // Sub-slice long verses into <= 5-second visual frames so background transitions
  // (auto-extend, auto-rotate, full-continuous) work smoothly even on single long ayahs like Ayat al-Kursi.
  const MAX_VISUAL_SLICE_MS = 5000;

  const pushClip = (v: QuranVerse, cycleOffset: number) => {
    const vs = cycleOffset + v.startMs;
    const ve = cycleOffset + v.endMs;
    const s = Math.max(vs, start);
    const e = Math.min(ve, end);
    const totalClipDur = Math.round(e - s);
    if (totalClipDur < 20) return;
    if (typeof v.surahStartMs !== 'number' || !Number.isFinite(v.surahStartMs)) {
      throw new ExportRequestError('NO_TIMING', 'تعذر قراءة توقيت الآيات الرسمي.');
    }

    let cursor = s;
    while (cursor < e) {
      const sliceEnd = Math.min(e, cursor + MAX_VISUAL_SLICE_MS);
      const sliceDur = Math.round(sliceEnd - cursor);
      if (sliceDur >= 20) {
        segs.push({
          verse: v,
          timeMs: cursor,
          durMs: sliceDur,
          audioSurah: v.surahNumber,
          audioStartMs: Math.round(v.surahStartMs + (cursor - vs)),
        });
      }
      cursor = sliceEnd;
    }
  };

  const repeated = end > baseMs + 1;
  if (!repeated) {
    for (const v of verses) {
      if (v.endMs <= start) continue;
      if (v.startMs >= end) break;
      pushClip(v, 0);
    }
  } else {
    const firstCycle = Math.floor(start / baseMs);
    const lastCycle = Math.floor((end - 1) / baseMs);
    for (let c = firstCycle; c <= lastCycle; c++) {
      const offset = c * baseMs;
      for (const v of verses) {
        if (offset + v.endMs <= start) continue;
        if (offset + v.startMs >= end) break;
        pushClip(v, offset);
      }
    }
  }
  return segs;
}
  part: ExportPart,
  verses: QuranVerse[],
  baseMs: number,
  totalMs: number
): Seg[] {
  const start = Math.max(0, part.startMs);
  const end = Math.min(totalMs, part.endMs);
  const segs: Seg[] = [];
  if (end <= start) return segs;

  const pushClip = (v: QuranVerse, cycleOffset: number) => {
    const vs = cycleOffset + v.startMs;
    const ve = cycleOffset + v.endMs;
    const s = Math.max(vs, start);
    const e = Math.min(ve, end);
    const dur = Math.round(e - s);
    if (dur < 20) return;
    if (typeof v.surahStartMs !== 'number' || !Number.isFinite(v.surahStartMs)) {
      throw new ExportRequestError('NO_TIMING', 'تعذر قراءة توقيت الآيات الرسمي.');
    }
    segs.push({
      verse: v,
      timeMs: s,
      durMs: dur,
      audioSurah: v.surahNumber,
      audioStartMs: Math.round(v.surahStartMs + (s - vs)),
    });
  };

  const repeated = end > baseMs + 1;
  if (!repeated) {
    for (const v of verses) {
      if (v.endMs <= start) continue;
      if (v.startMs >= end) break;
      pushClip(v, 0);
    }
  } else {
    const firstCycle = Math.floor(start / baseMs);
    const lastCycle = Math.floor((end - 1) / baseMs);
    for (let c = firstCycle; c <= lastCycle; c++) {
      const offset = c * baseMs;
      for (const v of verses) {
        if (offset + v.endMs <= start) continue;
        if (offset + v.startMs >= end) break;
        pushClip(v, offset);
      }
    }
  }
  return segs;
}

function buildBlocks(parts: ExportPart[], verses: QuranVerse[], baseMs: number, totalMs: number): {
  blocks: Block[];
  partBlockIds: number[][];
} {
  const blocks: Block[] = [];
  const partBlockIds: number[][] = parts.map(() => []);
  for (let pi = 0; pi < parts.length; pi++) {
    const segs = buildSegmentsForPart(parts[pi], verses, baseMs, totalMs);
    let current: Block | null = null;
    for (const seg of segs) {
      const contiguous =
        current &&
        current.surahNumber === seg.audioSurah &&
        Math.abs(seg.audioStartMs - (current.audioStartMs + current.audioDurMs)) <= 5;
      if (contiguous && current) {
        current.segs.push(seg);
        current.audioDurMs += seg.durMs;
      } else {
        current = {
          id: blocks.length,
          surahNumber: seg.audioSurah,
          surahName: seg.verse.surahName,
          audioStartMs: seg.audioStartMs,
          audioDurMs: seg.durMs,
          segs: [seg],
          partIndex: pi,
        };
        blocks.push(current);
        partBlockIds[pi].push(current.id);
      }
    }
  }
  return { blocks, partBlockIds };
}

/* -------------------------------------------------------------------------- */
/*  ffmpeg                                                                    */
/* -------------------------------------------------------------------------- */

interface AbortState {
  aborted: boolean;
  children: Set<ChildProcess>;
}

function runFfmpeg(bin: string, args: string[], abort: AbortState): Promise<void> {
  return new Promise((resolve, reject) => {
    if (abort.aborted) {
      reject(new Error('ABORTED'));
      return;
    }
    const child = spawn(bin, args, { stdio: ['ignore', 'ignore', 'pipe'] });
    abort.children.add(child);
    let stderr = '';
    child.stderr.on('data', (chunk) => {
      stderr = (stderr + String(chunk)).slice(-4000);
    });
    child.on('error', (err) => {
      abort.children.delete(child);
      reject(new Error(`FFMPEG_SPAWN: ${err.message}`));
    });
    child.on('close', (code) => {
      abort.children.delete(child);
      if (abort.aborted) {
        reject(new Error('ABORTED'));
      } else if (code === 0) {
        resolve();
      } else {
        console.error(`[ffmpeg] exit ${code}\n${stderr.slice(-1500)}`);
        reject(new Error(`FFMPEG_EXIT_${code}: ${stderr.slice(-600)}`));
      }
    });
  });
}

async function downloadSurahAudio(
  reciterId: string,
  baseUrl: string,
  surahNumber: number,
  cacheRoot: string
): Promise<string> {
  const dir = path.join(cacheRoot, 'audio', reciterId);
  await fsp.mkdir(dir, { recursive: true });
  const filePath = path.join(dir, `${String(surahNumber).padStart(3, '0')}.mp3`);
  try {
    const stat = await fsp.stat(filePath);
    if (stat.size > 60_000) return filePath;
  } catch {
    // Download below
  }

  const url = buildMp3QuranSurahUrl(baseUrl, surahNumber);
  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 120000);
    try {
     const res = await fetch(url, {
  signal: controller.signal,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Referer': 'https://pixabay.com',
  },
});
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const contentType = (res.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('json') || contentType.includes('html')) throw new Error('Invalid content');
      const bytes = new Uint8Array(await res.arrayBuffer());
      if (bytes.byteLength < 60_000) throw new Error('Audio too small');
      const tmp = `${filePath}.${crypto.randomBytes(4).toString('hex')}.part`;
      await fsp.writeFile(tmp, bytes);
      await fsp.rename(tmp, filePath);
      return filePath;
    } catch (err) {
      lastErr = err;
    } finally {
      clearTimeout(timer);
    }
  }
  throw new ExportRequestError(
    'AUDIO_DOWNLOAD',
    `تعذر تنزيل تلاوة سورة رقم ${surahNumber}: ${lastErr instanceof Error ? lastErr.message : 'خطأ'}`
  );
}

async function mapLimit<T>(items: T[], limit: number, fn: (item: T, index: number) => Promise<void>) {
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next;
      next += 1;
      await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, () => worker()));
}

const tick = () => new Promise<void>((resolve) => setImmediate(resolve));

/* -------------------------------------------------------------------------- */
/*  Jobs                                                                      */
/* -------------------------------------------------------------------------- */

interface JobFile {
  info: NativeExportFileInfo;
  filePath: string;
}

interface JobRecord {
  id: string;
  status: NativeExportJobStatus;
  dir: string;
  abort: AbortState;
  files: JobFile[];
  createdAt: number;
  timers: NodeJS.Timeout[];
}

const jobs = new Map<string, JobRecord>();
const ACTIVE_STATES = new Set(['preparing', 'rendering', 'muxing']);

function cloneStatus(status: NativeExportJobStatus): NativeExportJobStatus {
  return {
    ...status,
    completedFiles: status.completedFiles.map((f) => ({ ...f })),
  };
}

function isActive(rec: JobRecord): boolean {
  return ACTIVE_STATES.has(rec.status.status);
}

async function safeRm(target: string): Promise<void> {
  try {
    await fsp.rm(target, { recursive: true, force: true });
  } catch {
    // ignore
  }
}

function scheduleJobCleanup(rec: JobRecord, delayMs: number, removeRecord: boolean): void {
  const timer = setTimeout(() => {
    void safeRm(rec.dir).finally(() => {
      if (removeRecord) jobs.delete(rec.id);
    });
  }, delayMs);
  timer.unref?.();
  rec.timers.push(timer);
}

async function pruneOldJobs(): Promise<void> {
  const now = Date.now();
  for (const rec of Array.from(jobs.values())) {
    if (!isActive(rec) && now - rec.createdAt > JOB_TTL_MS) {
      rec.timers.forEach((t) => clearTimeout(t));
      jobs.delete(rec.id);
      await safeRm(rec.dir);
    }
  }
}

export function getQuranExportJob(id: string): NativeExportJobStatus | null {
  const rec = jobs.get(id);
  return rec ? cloneStatus(rec.status) : null;
}

export function getQuranExportFile(id: string, index: number): JobFile | null {
  const rec = jobs.get(id);
  if (!rec || !Number.isInteger(index) || index < 0 || index >= rec.files.length) return null;
  return rec.files[index];
}

export function cancelQuranExportJob(id: string): boolean {
  const rec = jobs.get(id);
  if (!rec) return false;
  if (!isActive(rec)) return true;
  rec.abort.aborted = true;
  for (const child of rec.abort.children) {
    try {
      child.kill('SIGKILL');
    } catch {
      // ignore
    }
  }
  rec.status = {
    ...rec.status,
    status: 'cancelled',
    percent: 0,
    message: 'تم إلغاء عملية التصدير',
    etaSeconds: null,
    finishedAt: Date.now(),
  };
  rec.files = [];
  scheduleJobCleanup(rec, 2 * 60 * 1000, true);
  return true;
}

export async function startQuranExportJob(
  rawBody: unknown,
  options: ExporterOptions
): Promise<NativeExportJobStatus> {
  const caps = await getQuranExportCapabilities();
  if (!caps.native) {
    throw new ExportRequestError('NATIVE_UNAVAILABLE', 'محرك التصدير السريع غير متاح على هذا الخادم.');
  }
  const parsed = sanitizeRequest(rawBody);
  const id = crypto.randomBytes(9).toString('hex');
  const dir = path.join(options.workRoot, id);
  await fsp.mkdir(dir, { recursive: true });
  await pruneOldJobs();

  // One heavy export at a time keeps the server fast and predictable.
  for (const other of Array.from(jobs.values())) {
    if (isActive(other) && other.id !== id) cancelQuranExportJob(other.id);
  }

  const startedAt = Date.now();
  const record: JobRecord = {
    id,
    dir,
    abort: { aborted: false, children: new Set() },
    files: [],
    createdAt: startedAt,
    timers: [],
    status: {
      id,
      status: 'preparing',
      percent: 1,
      message: 'جاري تجهيز خطة التصدير...',
      etaSeconds: null,
      totalParts: 0,
      currentPart: 1,
      totalFiles: 0,
      completedFiles: [],
      startedAt,
    },
  };
  jobs.set(id, record);

  void runJob(record, parsed, options).catch(async (err) => {
    if (record.abort.aborted || (err instanceof Error && err.message === 'ABORTED')) {
      record.status = {
        ...record.status,
        status: 'cancelled',
        percent: 0,
        message: 'تم إلغاء عملية التصدير',
        etaSeconds: null,
        finishedAt: Date.now(),
      };
      await safeRm(record.dir);
      scheduleJobCleanup(record, 2 * 60 * 1000, false);
      return;
    }
    const message = messageForError(err);
    record.status = {
      ...record.status,
      status: 'error',
      percent: 0,
      message,
      error: message,
      etaSeconds: null,
      finishedAt: Date.now(),
    };
    await safeRm(record.dir);
    scheduleJobCleanup(record, 10 * 60 * 1000, true);
  });

  return cloneStatus(record.status);
}

function messageForError(err: unknown): string {
  if (err instanceof ExportRequestError) return err.message;
  if (err instanceof Error) {
    if (err.message.startsWith('FFMPEG')) {
      return 'تعذر ترميز أحد مقاطع الفيديو. أعد المحاولة.';
    }
    if (err.message === 'MAX_DURATION') {
      return 'المدة المطلوبة تتجاوز الحد الأقصى المسموح للتصدير (48 ساعة).';
    }
    if (err.message === 'NO_TIMING') {
      return 'تعذر جلب توقيت الآيات الرسمي. تحقق من الاتصال ثم أعد المحاولة.';
    }
    if (err.message === 'EMPTY_TIMELINE') {
      return 'لا توجد آيات جاهزة للتصدير. اختر محتوى أولاً.';
    }
  }
  return 'تعذر إكمال عملية التصدير. أعد المحاولة.';
}

async function runJob(
  record: JobRecord,
  parsed: ReturnType<typeof sanitizeRequest>,
  options: ExporterOptions
): Promise<void> {
  const { request, selection, repeatMode, repeatCount, targetMinutes } = parsed;
  const abort = record.abort;
  const startedAt = record.status.startedAt;
  const canvasMod = await getCanvasModule();
  if (!canvasMod) throw new ExportRequestError('NATIVE_UNAVAILABLE', 'محرك الرسم غير متاح.');
  ensureFonts(canvasMod, options.projectRoot);
  const ffmpeg = ffmpegBin(options);

  const setProgress = (
    patch: Partial<NativeExportJobStatus>,
    percent?: number
  ) => {
    const nextPercent = percent !== undefined ? percent : record.status.percent;
    const clamped = Math.max(0, Math.min(100, Math.round(nextPercent)));
    record.status = {
      ...record.status,
      ...patch,
      percent: clamped,
      etaSeconds: calculateEtaSeconds(clamped, Date.now() - startedAt),
    };
  };

  if (abort.aborted) throw new Error('ABORTED');

  setProgress({ status: 'preparing', percent: 2, message: 'جاري تحميل الآيات وتوقيتها الرسمي...' });
  const reciter = resolveReciter(request.reciterId);
  const loaded = await loadQuranSelectionVerses(selection, reciter.id, request.style.translationLang);
  const verses = loaded.verses;
  if (verses.length === 0) throw new Error('EMPTY_TIMELINE');
  if (!loaded.exactTiming) throw new Error('NO_TIMING');

  const baseMs = Math.max(1, verses[verses.length - 1].endMs);
  const rawTotal =
    repeatMode === 'count'
      ? baseMs * Math.max(1, repeatCount)
      : targetMinutes > 0
      ? Math.max(baseMs, Math.round(targetMinutes * 60 * 1000))
      : baseMs;
  if (rawTotal > MAX_SUPPORTED_DURATION_MS + 1000) throw new Error('MAX_DURATION');
  const totalMs = Math.max(1000, Math.min(Math.round(rawTotal), MAX_SUPPORTED_DURATION_MS));

  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  const groups = planExportGroups(parts, request.layout);
  const totalFiles = Math.max(1, groups.length);
  const partToFileIndex = new Map<number, number>();
  groups.forEach((g, gi) => g.parts.forEach((p) => partToFileIndex.set(p.index, gi)));

  const { blocks, partBlockIds } = buildBlocks(parts, verses, baseMs, totalMs);
  if (blocks.length === 0) throw new Error('EMPTY_TIMELINE');

  const framesTotal = blocks.reduce((acc, b) => acc + b.segs.length, 0);
  setProgress(
    {
      totalParts: totalFiles,
      totalFiles,
      framesDone: 0,
      framesTotal,
      blocksDone: 0,
      blocksTotal: blocks.length,
      currentPart: 1,
      currentPartLabel: groups[0]?.label,
    },
    3
  );

  // 1. Ensure every surah MP3 needed is on disk (cache survives across jobs).
  const uniqueSurahs = Array.from(new Set(blocks.map((b) => b.surahNumber)));
  const audioPaths = new Map<number, string>();
  let downloaded = 0;
  await mapLimit(uniqueSurahs, 4, async (surahNumber) => {
    if (abort.aborted) throw new Error('ABORTED');
    const filePath = await downloadSurahAudio(
      reciter.id,
      reciter.mp3QuranBaseUrl,
      surahNumber,
      options.workRoot
    );
    audioPaths.set(surahNumber, filePath);
    downloaded += 1;
    setProgress(
      {
        message: `جاري تجهيز التلاوة (${downloaded}/${uniqueSurahs.length})...`,
      },
      3 + 3 * (downloaded / Math.max(1, uniqueSurahs.length))
    );
  });

  // 2. Render frames + encode blocks with overlap between canvas work and ffmpeg.
  const { width, height } = getResolutionDimensions(request.style.aspectRatio, request.quality);
  const canvas = canvasMod.createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const framesDir = path.join(record.dir, 'frames');
  const blocksDir = path.join(record.dir, 'blocks');
  await fsp.mkdir(framesDir, { recursive: true });
  await fsp.mkdir(blocksDir, { recursive: true });

  const backgroundStore = new BackgroundImageStore(canvasMod, options.projectRoot);
  const translationDir = getTranslationDir(request.style.translationLang);
  const encodeConcurrency = Math.max(1, Math.min(MAX_BLOCK_CONCURRENCY, os.cpus().length - 1 || 1));
  const runningEncodes = new Set<Promise<void>>();
  const blockPaths = new Map<number, string>();
  let framesDone = 0;
  let blocksDone = 0;
  let encodeError: Error | null = null;

  const blockPath = (blockId: number) => path.join(blocksDir, `b${blockId}.mp4`);

  const launchEncode = (block: Block, listPath: string, framePaths: string[]) => {
    const outPath = blockPath(block.id);
    const durSec = block.audioDurMs / 1000;
    const args = [
      '-y',
      '-hide_banner',
      '-loglevel',
      'error',
      '-f',
      'concat',
      '-safe',
      '0',
      '-i',
      listPath,
      '-ss',
      (block.audioStartMs / 1000).toFixed(3),
      '-t',
      durSec.toFixed(3),
      '-i',
      audioPaths.get(block.surahNumber) as string,
    '-r',
'25',
      '-c:v',
      'libx264',
      '-preset',
      VIDEO_PRESET,
      '-tune',
      'stillimage',
      '-crf',
      VIDEO_CRF,
      '-pix_fmt',
      'yuv420p',
      '-g',
      '48',
      '-c:a',
      'aac',
      '-aac_coder',
      'fast',
      '-ac',
      '1',
      '-b:a',
      AUDIO_BITRATE,
      '-t',
      durSec.toFixed(3),
      '-movflags',
      '+faststart',
      outPath,
    ];
    const task = runFfmpeg(ffmpeg, args, abort)
      .then(async () => {
        blockPaths.set(block.id, outPath);
        blocksDone += 1;
        setProgress(
          {
            blocksDone,
            blocksTotal: blocks.length,
            message: `جاري ترميز المقاطع (${blocksDone}/${blocks.length})...`,
          },
          Math.min(88, 8 + 78 * (framesDone / Math.max(1, framesTotal)) + 6 * (blocksDone / blocks.length))
        );
      })
      .catch((err) => {
        if (!encodeError) encodeError = err instanceof Error ? err : new Error(String(err));
        throw err;
      })
      .finally(async () => {
        await Promise.all(
          [...framePaths, listPath].map((p) => fsp.rm(p, { force: true }).catch(() => {}))
        );
        runningEncodes.delete(task);
      });
    runningEncodes.add(task);
    // Prevent unhandled rejection warnings; the awaited drain surfaces the error.
    task.catch(() => {});
  };

  const drainEncodes = async () => {
    while (runningEncodes.size > 0) {
      await Promise.allSettled(Array.from(runningEncodes));
    }
  };

  for (const block of blocks) {
    if (abort.aborted) throw new Error('ABORTED');
    if (encodeError) throw encodeError;
    while (runningEncodes.size >= encodeConcurrency) {
      await Promise.race(Array.from(runningEncodes).map((p) => p.catch(() => {})));
    }

    const fileIndex = partToFileIndex.get(block.partIndex) ?? 0;
    const fileLabel = groups[fileIndex]?.label || block.surahName;
    const listLines: string[] = [];
    const framePaths: string[] = [];
    let lastFramePath = '';

    for (let fi = 0; fi < block.segs.length; fi++) {
      if (abort.aborted) throw new Error('ABORTED');
      const seg = block.segs[fi];
      const bgInfo = getBackgroundAtTime(
        seg.timeMs + 500,
        request.backgrounds,
        request.bgLoopMode,
        totalMs
      );
      const bgImg = await backgroundStore.get(bgInfo.asset);

      renderStudioFrame({
        ctx: ctx as unknown as CanvasRenderingContext2D,
        width,
        height,
        timeMs: seg.timeMs + 500,
        localBgSec: bgInfo.localTimeSec,
        mode: 'quran',
        verse: seg.verse,
        hadithSlide: null,
        style: request.style,
        backgroundAsset: bgInfo.asset,
        bgImageElement: bgImg as unknown as HTMLImageElement | null,
        crossfadeAlpha: bgInfo.crossfadeAlpha,
        reciterName: request.reciterName,
        translationDir,
      });

      const jpg = canvas.toBuffer('image/jpeg', JPEG_QUALITY);
      const framePath = path.join(framesDir, `b${block.id}_${fi}.jpg`);
      await fsp.writeFile(framePath, jpg);
      framePaths.push(framePath);
      lastFramePath = framePath;

      let frameDurSec = seg.durMs / 1000;
      if (fi === block.segs.length - 1) {
        frameDurSec = Math.max(0.04, frameDurSec - VFR_TAIL_EPS_SEC);
      }
      listLines.push(`file '${path.basename(framePath)}'`, `duration ${frameDurSec.toFixed(3)}`);

      framesDone += 1;
      if (fi % 3 === 2 || fi === block.segs.length - 1) {
        setProgress(
          {
            status: 'rendering',
            framesDone,
            framesTotal,
            currentPart: fileIndex + 1,
            currentPartLabel: fileLabel,
            message: `[${fileIndex + 1}/${totalFiles}] ${fileLabel} — جاري توليد الصور (${framesDone}/${framesTotal})...`,
          },
          Math.min(86, 6 + 80 * (framesDone / Math.max(1, framesTotal)))
        );
        await tick();
      }
    }

    if (lastFramePath) {
      listLines.push(
        `file '${path.basename(lastFramePath)}'`,
        `duration ${VFR_TAIL_EPS_SEC.toFixed(3)}`
      );
    }
    const listPath = path.join(framesDir, `b${block.id}.txt`);
    await fsp.writeFile(listPath, new TextEncoder().encode(listLines.join('\n')), 'utf8');
    launchEncode(block, listPath, framePaths);
    await tick();
  }

  await drainEncodes();
  if (encodeError) throw encodeError;
  if (abort.aborted) throw new Error('ABORTED');
  if (blockPaths.size !== blocks.length) throw new Error('FFMPEG_EXIT_MISSING');

  // 3. Assemble the final files (lossless stream-copy concatenation).
  setProgress({ status: 'muxing', message: 'جاري تجميع الملفات النهائية...' }, 90);
  const outDir = path.join(record.dir, 'out');
  await fsp.mkdir(outDir, { recursive: true });

  for (let gi = 0; gi < groups.length; gi++) {
    if (abort.aborted) throw new Error('ABORTED');
    const group = groups[gi];
    const orderedBlockIds = group.parts.flatMap((p) => partBlockIds[p.index] || []);
    if (orderedBlockIds.length === 0) throw new Error('EMPTY_TIMELINE');
    const outPath = path.join(outDir, `file_${gi}.mp4`);

    if (orderedBlockIds.length === 1) {
      await fsp.rename(blockPaths.get(orderedBlockIds[0]) as string, outPath);
    } else {
      const listPath = path.join(outDir, `list_${gi}.txt`);
      const lines = orderedBlockIds
        .map((bid) => `file '${(blockPaths.get(bid) as string).replace(/'/g, "'\\''")}'`)
        .join('\n');
      await fsp.writeFile(listPath, new TextEncoder().encode(lines), 'utf8');
      await runFfmpeg(
        ffmpeg,
        [
          '-y',
          '-hide_banner',
          '-loglevel',
          'error',
          '-f',
          'concat',
          '-safe',
          '0',
          '-i',
          listPath,
          '-c',
          'copy',
          '-movflags',
          '+faststart',
          outPath,
        ],
        abort
      );
      await fsp.rm(listPath, { force: true }).catch(() => {});
    }

    const stat = await fsp.stat(outPath);
    const info: NativeExportFileInfo = {
      index: gi,
      filename: group.filename,
      label: group.label,
      durationMs: group.durationMs,
      sizeBytes: stat.size,
      downloadUrl: `/api/export/quran/${record.id}/file/${gi}`,
    };
    record.files.push({ info, filePath: outPath });
    record.status.completedFiles.push({ ...info });
    setProgress(
      {
        completedFiles: record.status.completedFiles.map((f) => ({ ...f })),
        currentPart: gi + 1,
        currentPartLabel: group.label,
        message:
          groups.length > 1
            ? `جاري تجهيز الملفات النهائية (${gi + 1}/${groups.length}) — ${group.label}`
            : 'جاري تجهيز الملف النهائي...',
      },
      90 + 9 * ((gi + 1) / groups.length)
    );
  }

  await safeRm(framesDir);
  await safeRm(blocksDir);

  const savedCount = record.files.length;
  const doneMessage =
    savedCount > 1
      ? `اكتمل التصدير: ${savedCount} ملف MP4 جاهز للتحميل.`
      : 'اكتمل إنشاء الفيديو بنجاح! جاهز للتحميل بصيغة MP4.';
  record.status = {
    ...record.status,
    status: 'completed',
    percent: 100,
    message: doneMessage,
    etaSeconds: 0,
    currentPart: totalFiles,
    finishedAt: Date.now(),
  };
  scheduleJobCleanup(record, JOB_TTL_MS, true);
}

export { sliceAndCalibrateVerses } from './quranData.ts';
