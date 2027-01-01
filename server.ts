import fs from 'fs';
import http from 'http';
import { Readable } from 'stream';
import type { ReadableStream as NodeReadableStream } from 'stream/web';
import { EdgeTTS } from '@andresaya/edge-tts';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import dotenv from 'dotenv';
import {
  SURAHS_CATALOG,
  RECITERS,
  FALLBACK_FATIHA_VERSES,
  buildEveryAyahUrl,
  buildMp3QuranSurahUrl,
} from './src/data/quranCatalog.ts';
import { CURATED_HADITHS } from './src/data/hadithCatalog.ts';
import { BUILTIN_MEDIA_ASSETS } from './src/data/mediaCatalog.ts';
import { cleanArabicHadithForSpeech } from './src/utils/timeline.ts';
import type { HadithBookId, HadithItem, MediaAsset, QuranVerse } from './src/types/studio.ts';
import {
  loadFullMushafVerses,
  loadFullSurahVerses,
  sanitizeTranslationLang,
  sliceAndCalibrateVerses,
} from './src/server/quranData.ts';
import {
  cancelQuranExportJob,
  ExportRequestError,
  getQuranExportCapabilities,
  getQuranExportFile,
  getQuranExportJob,
  startQuranExportJob,
  buildQuranExportRequest,
} from './src/server/quranExporter.ts';
import {
  cancelRemoteRender,
  dispatchRemoteRender,
  getRemoteRenderStatus,
  isRemoteRenderConfigured,
} from './src/server/githubActions.ts';
import type { NativeQuranExportRequest } from './src/types/export.ts';
dotenv.config({ override: true });
// v0 writes project environment variables to .env.development.local (not .env)
dotenv.config({ path: '.env.development.local', override: true });

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ALLOWED_AUDIO_HOSTS = new Set([
  'cdn.islamic.network',
  'everyayah.com',
  'www.everyayah.com',
  'verses.quran.foundation',
  'download.quranicaudio.com',
  'audio.qurancdn.com',
  'server11.mp3quran.net',
  'cdn.mp3quran.net',
]);

const ALLOWED_MEDIA_HOSTS = new Set([
  'cdn.pixabay.com',
  'pixabay.com',
  'vod-progressive.akamaized.net',
  'i.vimeocdn.com',
]);

const ALLOWED_EDGE_MALE_VOICES = new Set([
  'ar-SA-HamedNeural',
  'ar-AE-HamdanNeural',
  'ar-QA-MoazNeural',
  'ar-KW-FahedNeural',
  'ar-OM-AbdullahNeural',
  'ar-BH-AliNeural',
  'ar-JO-TaimNeural',
  'ar-EG-ShakirNeural',
  'ar-SY-LaithNeural',
  'ar-YE-SalehNeural',
  'ar-IQ-BasselNeural',
  'ar-LB-RamiNeural',
  'ar-LY-OmarNeural',
  'ar-MA-JamalNeural',
  'ar-DZ-IsmaelNeural',
  'ar-TN-HediNeural',
]);

// Distinct pitch + cadence per narrator so every Arabic male voice is clearly recognisable.
// A wide spread (−34Hz … +30Hz) makes the difference obvious instead of barely audible.
const EDGE_VOICE_PITCH: Record<string, string> = {
  'ar-SA-HamedNeural': '+2Hz',
  'ar-AE-HamdanNeural': '-28Hz',
  'ar-QA-MoazNeural': '+18Hz',
  'ar-KW-FahedNeural': '-34Hz',
  'ar-OM-AbdullahNeural': '-10Hz',
  'ar-BH-AliNeural': '+26Hz',
  'ar-JO-TaimNeural': '+10Hz',
  'ar-EG-ShakirNeural': '-20Hz',
  'ar-SY-LaithNeural': '+6Hz',
  'ar-YE-SalehNeural': '-25Hz',
  'ar-IQ-BasselNeural': '+14Hz',
  'ar-LB-RamiNeural': '-6Hz',
  'ar-LY-OmarNeural': '+22Hz',
  'ar-MA-JamalNeural': '-15Hz',
  'ar-DZ-IsmaelNeural': '+30Hz',
  'ar-TN-HediNeural': '-3Hz',
};

// Small per-narrator pace offsets so timbre AND cadence differ between voices.
const EDGE_VOICE_RATE: Record<string, number> = {
  'ar-SA-HamedNeural': 0,
  'ar-AE-HamdanNeural': -5,
  'ar-QA-MoazNeural': 3,
  'ar-KW-FahedNeural': -6,
  'ar-OM-AbdullahNeural': -3,
  'ar-BH-AliNeural': 4,
  'ar-JO-TaimNeural': 6,
  'ar-EG-ShakirNeural': -4,
  'ar-SY-LaithNeural': 2,
  'ar-YE-SalehNeural': -2,
  'ar-IQ-BasselNeural': 5,
  'ar-LB-RamiNeural': 1,
  'ar-LY-OmarNeural': 3,
  'ar-MA-JamalNeural': -1,
  'ar-DZ-IsmaelNeural': 4,
  'ar-TN-HediNeural': 2,
};

// Cross-platform temp root (os.tmpdir()). Using a literal '/tmp' would resolve to the drive
// root on Windows and can fail without admin rights.
const APP_TMP_ROOT = path.join(os.tmpdir(), 'mishkat');

// --- Server-side accounts ---------------------------------------------------------------
// Accounts are stored in a small JSON file so the same username/password works on any device
// that can reach this server (same LAN, or wherever it is deployed). Passwords are salted+hashed.
const ACCOUNTS_FILE = path.join(APP_TMP_ROOT, 'mishkat_accounts.json');

interface StoredAccount {
  username: string;
  salt: string;
  hash: string;
  createdAt: string;
}

function hashAccountPassword(password: string, salt: string): string {
  return crypto.createHash('sha256').update(`${salt}:${password}`).digest('hex');
}

async function readAccounts(): Promise<StoredAccount[]> {
  try {
    const raw = await fs.promises.readFile(ACCOUNTS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAccount[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeAccounts(accounts: StoredAccount[]): Promise<void> {
  await fs.promises.mkdir(APP_TMP_ROOT, { recursive: true });
  await fs.promises.writeFile(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2), 'utf8');
}

const PIXABAY_POOL_CACHE_FILE = path.join(APP_TMP_ROOT, 'mishkat_pixabay_pool_v7.json');
const PIXABAY_POOL_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours
// Pixabay allows per_page up to 200 on both the photo and video endpoints
const PIXABAY_PER_PAGE = 200;
let pixabayMasterPool: { timestamp: number; items: MediaAsset[] } | null = null;
let pixabayPoolLoadingPromise: Promise<MediaAsset[]> | null = null;
let lastEdgeTtsCallAt = 0;

type FawazBookKey =
  | 'bukhari'
  | 'muslim'
  | 'tirmidhi'
  | 'abudawud'
  | 'nasai'
  | 'ibnmajah'
  | 'malik'
  | 'nawawi40'
  | 'qudsi';

type ExtraSunnahBookKey =
  | 'mishkat'
  | 'darimi'
  | 'riyad'
  | 'bulugh'
  | 'ahmad'
  | 'adab'
  | 'shamail'
  | 'dehlawi';

const HADITH_BOOK_SOURCES: Record<
  FawazBookKey,
  { edition: string; label: string; approxCount: number }
> = {
  bukhari: { edition: 'ara-bukhari', label: 'صحيح البخاري', approxCount: 7589 },
  muslim: { edition: 'ara-muslim', label: 'صحيح مسلم', approxCount: 7563 },
  tirmidhi: { edition: 'ara-tirmidhi', label: 'جامع الترمذي', approxCount: 3998 },
  abudawud: { edition: 'ara-abudawud', label: 'سنن أبي داود', approxCount: 5274 },
  nasai: { edition: 'ara-nasai', label: 'سنن النسائي', approxCount: 5765 },
  ibnmajah: { edition: 'ara-ibnmajah', label: 'سنن ابن ماجه', approxCount: 4343 },
  malik: { edition: 'ara-malik', label: 'موطأ مالك', approxCount: 1858 },
  nawawi40: { edition: 'ara-nawawi', label: 'الأربعون النووية', approxCount: 42 },
  qudsi: { edition: 'ara-qudsi', label: 'الأحاديث القدسية', approxCount: 40 },
};

const EXTRA_SUNNAH_BOOK_SOURCES: Record<
  ExtraSunnahBookKey,
  { path: string; label: string; approxCount: number; defaultGrade: string }
> = {
  mishkat: {
    path: 'other_books/mishkat_almasabih.json',
    label: 'مشكاة المصابيح',
    approxCount: 4428,
    defaultGrade: 'مخرج في مشكاة المصابيح',
  },
  darimi: {
    path: 'the_9_books/darimi.json',
    label: 'سنن الدارمي',
    approxCount: 3406,
    defaultGrade: 'مخرج في سنن الدارمي',
  },
  riyad: {
    path: 'other_books/riyad_assalihin.json',
    label: 'رياض الصالحين',
    approxCount: 1896,
    defaultGrade: 'من رياض الصالحين للإمام النووي',
  },
  bulugh: {
    path: 'other_books/bulugh_almaram.json',
    label: 'بلوغ المرام',
    approxCount: 1767,
    defaultGrade: 'من بلوغ المرام لابن حجر',
  },
  ahmad: {
    path: 'the_9_books/ahmed.json',
    label: 'مسند الإمام أحمد',
    approxCount: 1374,
    defaultGrade: 'مخرج في مسند الإمام أحمد',
  },
  adab: {
    path: 'other_books/aladab_almufrad.json',
    label: 'الأدب المفرد للبخاري',
    approxCount: 1326,
    defaultGrade: 'مخرج في الأدب المفرد للبخاري',
  },
  shamail: {
    path: 'other_books/shamail_muhammadiyah.json',
    label: 'الشمائل المحمدية',
    approxCount: 402,
    defaultGrade: 'من الشمائل المحمدية للترمذي',
  },
  dehlawi: {
    path: 'forties/shahwaliullah40.json',
    label: 'الأربعون الدهلوية',
    approxCount: 40,
    defaultGrade: 'الأربعون لولي الله الدهلوي',
  },
};

const ALL_HADITH_BOOK_KEYS = Object.keys(HADITH_BOOK_SOURCES) as FawazBookKey[];
const ALL_EXTRA_SUNNAH_BOOK_KEYS = Object.keys(EXTRA_SUNNAH_BOOK_SOURCES) as ExtraSunnahBookKey[];

// Cross-platform temp root (os.tmpdir()). Using a literal '/tmp' would resolve to the drive
// root on Windows and can fail without admin rights.
const HADITH_CACHE_DIR = path.join(APP_TMP_ROOT, 'mishkat_hadiths');
const TTS_CACHE_DIR = path.join(APP_TMP_ROOT, 'mishkat_tts_cache');

const hadithMemoryCache = new Map<string, HadithItem[]>();
const hadithLoadingPromises = new Map<string, Promise<HadithItem[]>>();
let hadeethEncCache: { timestamp: number; items: HadithItem[] } | null = null;

function isSafeExternalUrl(rawUrl: string, allowedHosts: Set<string>): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return null;
    }
    if (!allowedHosts.has(host)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function normalizeArabic(text: string): string {
  return (text || '')
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ؤ/g, 'و')
    .replace(/ئ/g, 'ي')
    .replace(/[^\u0600-\u06FF0-9a-zA-Z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function cleanTextForTts(text: string): string {
  return cleanArabicHadithForSpeech(text);
}

function mapEdgeMaleVoice(rawVoice: string): string {
  const candidate = rawVoice.trim();
  if (ALLOWED_EDGE_MALE_VOICES.has(candidate)) {
    return candidate;
  }
  const lower = candidate.toLowerCase();
  if (lower.includes('hamdan') || lower.includes('ae')) return 'ar-AE-HamdanNeural';
  if (lower.includes('moaz') || lower.includes('qa')) return 'ar-QA-MoazNeural';
  if (lower.includes('fahed') || lower.includes('fahad') || lower.includes('kw')) return 'ar-KW-FahedNeural';
  if (lower.includes('abdullah') || lower.includes('om')) return 'ar-OM-AbdullahNeural';
  if (lower.includes('ali') || lower.includes('bh')) return 'ar-BH-AliNeural';
  if (lower.includes('taim') || lower.includes('jo')) return 'ar-JO-TaimNeural';
  if (lower.includes('shakir') || lower.includes('eg')) return 'ar-EG-ShakirNeural';
  if (lower.includes('laith') || lower.includes('sy')) return 'ar-SY-LaithNeural';
  if (lower.includes('saleh') || lower.includes('ye')) return 'ar-YE-SalehNeural';
  return 'ar-SA-HamedNeural';
}

function splitArabicIntoTtsChunks(text: string, maxLen = 175): string[] {
  const chunks: string[] = [];
  const sentences = text
    .split(/(?<=[.،؛:؟!])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  let current = '';
  for (const s of sentences) {
    if (s.length > maxLen) {
      if (current) {
        chunks.push(current);
        current = '';
      }
      const words = s.split(/\s+/);
      let line = '';
      for (const w of words) {
        if ((line + ' ' + w).trim().length > maxLen) {
          if (line) chunks.push(line.trim());
          line = w;
        } else {
          line = `${line} ${w}`.trim();
        }
      }
      if (line) chunks.push(line.trim());
    } else if ((current + ' ' + s).trim().length > maxLen) {
      if (current) chunks.push(current.trim());
      current = s;
    } else {
      current = `${current} ${s}`.trim();
    }
  }
  if (current) chunks.push(current.trim());
  return chunks.length > 0 ? chunks : [text.slice(0, maxLen)];
}

async function synthesizeEdgeTtsFree(
  text: string,
  voice: string,
  rate: string,
  pitch: string
): Promise<Buffer> {
  // Space calls slightly so Microsoft Edge never rate-limits rapid consecutive previews
  const now = Date.now();
  const waitMs = Math.max(0, 220 - (now - lastEdgeTtsCallAt));
  if (waitMs > 0) {
    await new Promise((r) => setTimeout(r, waitMs));
  }
  lastEdgeTtsCallAt = Date.now();

  let lastErr: unknown;
  // Retry before ever falling back, so a single transient Edge failure is not
  // mistaken for "this voice is unavailable" (the backup engine has one fixed voice).
  // Throttling (HTTP 429) gets a longer backoff so distinct narrators keep their own voice
  // instead of collapsing onto the single shared backup recording.
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const tts = new EdgeTTS();
      await Promise.race([
        tts.synthesize(text, voice, { rate, pitch }),
        new Promise((_, reject) => setTimeout(() => reject(new Error('EdgeTTS timeout')), 12000)),
      ]);
      const buf = tts.toBuffer();
      if (buf && buf.length > 1000) return buf;
      throw new Error('Empty audio buffer from EdgeTTS');
    } catch (err) {
      lastErr = err;
      if (attempt < 3) {
        const message = err instanceof Error ? err.message : '';
        const throttled = message.includes('429');
        await new Promise((r) => setTimeout(r, (throttled ? 1400 : 500) * (attempt + 1)));
      }
    }
  }
  throw lastErr instanceof Error ? lastErr : new Error('EdgeTTS failed');
}

async function synthesizeGoogleFreeFallback(text: string): Promise<Buffer | null> {
  const chunks = splitArabicIntoTtsChunks(text, 175);
  const buffers: Buffer[] = [];
  for (const chunk of chunks) {
    const url = `https://translate.google.com/translate_tts?ie=UTF-8&tl=ar&client=tw-ob&q=${encodeURIComponent(
      chunk
    )}`;
    const resp = await fetchWithTimeout(
      url,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0',
        },
      },
      9000
    );
    if (!resp.ok) return null;
    const arr = Buffer.from(await resp.arrayBuffer());
    if (arr.length > 400) buffers.push(arr);
  }
  if (buffers.length === 0) return null;
  return Buffer.concat(buffers);
}

interface PixabayVideoHit {
  id: number;
  duration: number;
  tags: string;
  videos: {
    small?: { url: string; thumbnail: string; width: number; height: number };
    medium?: { url: string; thumbnail: string; width: number; height: number };
    large?: { url: string; width: number; height: number };
  };
}

interface PixabayImageHit {
  id: number;
  tags: string;
  previewURL?: string;
  largeImageURL: string;
  webformatURL: string;
  imageWidth: number;
  imageHeight: number;
}

// Strict Islamic-safe nature-only filter: blocks non-Islamic religious symbols, churches, crosses,
// idols, temples, holidays, graves, people/women, couples, alcohol, music, parties, pigs, dogs, etc.
const ISLAMIC_BLOCKED_MEDIA_REGEX = new RegExp(
  '\\b(' +
    [
      // Non-Islamic religious buildings, symbols, figures, holidays
      'church', 'churches', 'cathedral', 'cathedrals', 'chapel', 'chapels', 'cross', 'crosses',
      'crucifix', 'jesus', 'christ', 'christian', 'christianity', 'catholic', 'orthodox',
      'protestant', 'bible', 'gospel', 'christmas', 'xmas', 'easter', 'santa', 'reindeer',
      'nativity', 'angel', 'angels', 'virgin', 'mary', 'madonna', 'saint', 'saints', 'priest',
      'nun', 'nuns', 'monk', 'monks', 'pope', 'altar', 'pew', 'steeple', 'belfry', 'abbey',
      'monastery', 'convent', 'vatican', 'hymn', 'rosary', 'stained glass', 'mistletoe', 'wreath',
      'holly', 'bauble', 'ornament', 'advent', 'lent', 'baptism', 'communion', 'chalice',
      'temple', 'temples', 'buddha', 'buddhist', 'buddhism', 'hindu', 'hinduism', 'shiva',
      'ganesh', 'ganesha', 'krishna', 'vishnu', 'pagoda', 'shrine', 'statue', 'statues',
      'idol', 'idols', 'sculpture', 'sculptures', 'synagogue', 'torah', 'menorah', 'jewish',
      'hanukkah', 'shaman', 'tarot', 'witch', 'witchcraft', 'halloween', 'pumpkin', 'skull',
      'skulls', 'skeleton', 'zombie', 'vampire', 'devil', 'demon', 'satan', 'hell', 'grave',
      'graves', 'graveyard', 'cemetery', 'tombstone', 'headstone', 'coffin', 'funeral', 'ghost',
      'spooky', 'horror', 'haunted', 'yoga', 'meditation', 'zen', 'karma', 'chakra', 'aura',
      'horoscope', 'zodiac', 'magic', 'magical', 'fairy', 'fairies', 'mermaid', 'unicorn',
      'dragon', 'mythology', 'goddess', 'deity', 'worship', 'prayer flag', 'incense', 'lotus buddha',
      'monument', 'memorial', 'obelisk', 'castle', 'catacomb', 'pantheon',
      // People, women, romance, nudity, fashion
      'woman', 'women', 'girl', 'girls', 'lady', 'ladies', 'female', 'bikini', 'swimsuit',
      'lingerie', 'underwear', 'nude', 'naked', 'sexy', 'sensual', 'erotic', 'porn', 'kiss',
      'kissing', 'couple', 'couples', 'lover', 'lovers', 'romance', 'romantic', 'valentine',
      'wedding', 'bride', 'groom', 'hug', 'hugging', 'makeup', 'fashion', 'dress', 'skirt',
      'model', 'models', 'selfie', 'portrait', 'portraits', 'face', 'faces', 'body', 'skin',
      'barefoot', 'legs', 'thigh', 'cleavage', 'beauty', 'glamour', 'man', 'men', 'boy', 'boys',
      'child', 'children', 'kid', 'kids', 'baby', 'family', 'people', 'person', 'human',
      'humans', 'crowd', 'hiker', 'hikers', 'hiking', 'tourist', 'tourists', 'traveler',
      'swimmer', 'surfer', 'surfing', 'runner', 'jogger', 'climber', 'cyclist', 'silhouette',
      // Music, dancing, partying, alcohol, smoking, gambling
      'dance', 'dancing', 'dancer', 'ballet', 'party', 'parties', 'club', 'nightclub', 'dj',
      'concert', 'music', 'musical', 'guitar', 'piano', 'violin', 'drum', 'drums', 'singer',
      'singing', 'band', 'festival', 'carnival', 'wine', 'beer', 'alcohol', 'champagne',
      'whiskey', 'vodka', 'cocktail', 'bar', 'pub', 'tavern', 'drunk', 'vineyard', 'winery',
      'brewery', 'cigarette', 'cigarettes', 'smoking', 'tobacco', 'vape', 'hookah', 'cigar',
      'casino', 'poker', 'gamble', 'gambling', 'dice', 'roulette',
      // Animals forbidden/inappropriate for Islamic studio background focus
      'pig', 'pigs', 'pork', 'bacon', 'swine', 'boar', 'ham', 'piglet', 'dog', 'dogs', 'puppy',
      'puppies', 'hound', 'husky', 'bulldog', 'shepherd', 'wolf',
      // Urban/misc clutter not fitting pure calm nature
      'weapon', 'gun', 'rifle', 'war', 'soldier', 'army', 'tank', 'blood', 'murder', 'city',
      'cities', 'cityscape', 'cityscapes', 'town', 'towns', 'townscape', 'roadtrip',
      'skyscraper', 'nightlife', 'neon', 'casino', 'flag', 'flags', 'halloween', 'christmas tree',
      'santa claus', 'easter egg', 'stained-glass',
      // Fantasy / outer-space renders that do not fit calm nature
      'alien', 'aliens', 'extraterrestrial', 'astronaut', 'astronauts', 'planet', 'planets',
      'jupiter', 'saturn', 'mars', 'ufo', 'space', 'outer space', 'fantasy', 'wyvern', 'scifi',
      // Man-made structures and vehicles so backgrounds stay pure calm nature
      'boat', 'boats', 'ship', 'ships', 'vessel', 'sailboat', 'yacht', 'ferry', 'kayak', 'canoe',
      'pier', 'dock', 'jetty', 'lighthouse', 'bridge', 'road', 'highway', 'railway', 'train',
      'car', 'cars', 'truck', 'bus', 'airplane', 'plane', 'helicopter', 'windmill', 'tower',
      'building', 'buildings', 'village', 'house', 'houses', 'hut', 'cabin', 'cottage', 'barn',
      'farm', 'fence', 'lamp', 'lantern', 'street', 'bench', 'playground',
    ]
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|') +
    ')\\b',
  'i'
);

const PURE_NATURE_ALLOW_REGEX =
  /\b(nature|landscape|mountain|mountains|forest|tree|trees|pine|rain|raining|waterfall|river|stream|lake|pond|ocean|sea|wave|waves|coast|shore|beach|sky|cloud|clouds|sunset|sunrise|dawn|dusk|twilight|star|stars|starry|milky way|galaxy|cosmos|moon|night|fog|mist|desert|dune|dunes|sand|meadow|valley|canyon|cliff|rock|rocks|water|droplet|drops|leaf|leaves|autumn|winter|snow|ice|storm|lightning|horizon|wilderness|creek|brook|falls|aurora|rainforest|woods|jungle|sunlight|sunbeam|rainbow|grass|hills|peak|peaks|glacier|fjord|island|field|blossom|flower|flowers|calm|peaceful)\b/i;

// Catches compound tags such as rowboat, boathouse, treehouse, lighthouse, sailboat.
const ISLAMIC_BLOCKED_MEDIA_COMPOUND_REGEX =
  /(boats?|ships?|houses?|villages?|towers?|bridges?|buildings?|lighthouses?|castles?|cottages?|cabins?|huts?|docks?|piers?|jett?y|vessels?|trains?|planes?|cars?|roads?)\b/i;

function isHalalNatureAsset(tags: string | undefined): boolean {
  const clean = (tags || '').toLowerCase();
  if (!clean) return false;
  if (ISLAMIC_BLOCKED_MEDIA_REGEX.test(clean)) return false;
  if (ISLAMIC_BLOCKED_MEDIA_COMPOUND_REGEX.test(clean)) return false;
  return PURE_NATURE_ALLOW_REGEX.test(clean);
}

// Re-validates assets already stored in the pool/cache so nothing that slipped in earlier can leak back.
function isHalalPoolAsset(asset: MediaAsset): boolean {
  if (asset.source !== 'pixabay') return true;
  return isHalalNatureAsset(`${asset.title} ${asset.category}`);
}

// A blocked search phrase never reaches Pixabay; only the safe built-in nature backgrounds are offered.
function isBlockedMediaQuery(query: string): boolean {
  const clean = query.toLowerCase().trim();
  if (!clean) return false;
  return ISLAMIC_BLOCKED_MEDIA_REGEX.test(clean);
}

const PIXABAY_NATURE_QUERIES: Array<{ q: string; category: MediaAsset['category']; pages: number }> = [
  { q: 'calm nature landscape', category: 'nature', pages: 3 },
  { q: 'green forest sunlight', category: 'forest', pages: 2 },
  { q: 'misty pine forest', category: 'forest', pages: 2 },
  { q: 'rain drops leaves', category: 'rain', pages: 2 },
  { q: 'ocean waves sunset', category: 'ocean', pages: 2 },
  { q: 'calm sea horizon', category: 'ocean', pages: 2 },
  { q: 'waterfall stream rocks', category: 'waterfall', pages: 2 },
  { q: 'sky twilight clouds', category: 'sky', pages: 2 },
  { q: 'golden sunrise sky', category: 'sky', pages: 2 },
  { q: 'starry night sky milky way', category: 'night', pages: 2 },
  { q: 'aurora borealis night sky', category: 'night', pages: 1 },
  { q: 'clouds mountain mist', category: 'clouds', pages: 2 },
  { q: 'mountains fog peaks', category: 'mountains', pages: 2 },
  { q: 'snowy mountain peaks', category: 'mountains', pages: 2 },
  { q: 'desert sand dunes sunset', category: 'desert', pages: 2 },
  { q: 'river lake reflection', category: 'nature', pages: 2 },
  { q: 'meadow flowers sunrise', category: 'nature', pages: 2 },
  { q: 'autumn forest path', category: 'forest', pages: 2 },
  { q: 'waterfall forest', category: 'waterfall', pages: 1 },
  { q: 'rainy window leaves', category: 'rain', pages: 1 },
];

const PIXABAY_MASTER_QUERIES: Array<{ q: string; category: MediaAsset['category']; page: number }> =
  PIXABAY_NATURE_QUERIES.flatMap((spec) =>
    Array.from({ length: spec.pages }, (_, idx) => ({
      q: spec.q,
      category: spec.category,
      page: idx + 1,
    }))
  );

function mapPixabayVideoHit(h: PixabayVideoHit, category: MediaAsset['category']): MediaAsset | null {
  if (!isHalalNatureAsset(h.tags)) return null;
  const vidFile = h.videos?.medium?.url
    ? h.videos.medium
    : h.videos?.large?.url
    ? h.videos.large
    : h.videos?.small;
  const vidUrl = vidFile?.url;
  if (!vidUrl) return null;
  const thumb = h.videos?.medium?.thumbnail || h.videos?.small?.thumbnail || '';
  return {
    id: `pixabay-vid-${h.id}`,
    type: 'video',
    category,
    title: h.tags
      ? `فيديو: ${h.tags
          .split(',')
          .slice(0, 3)
          .map((s) => s.trim())
          .join(' · ')}`
      : `فيديو طبيعي (${h.duration} ث)`,
    url: `/api/proxy/media?url=${encodeURIComponent(vidUrl)}`,
    previewUrl: thumb ? `/api/proxy/media?url=${encodeURIComponent(thumb)}` : '',
    durationSec: Math.max(5, h.duration || 20),
    source: 'pixabay',
    aspectHint: vidFile && vidFile.height > vidFile.width ? 'portrait' : 'landscape',
  };
}

function mapPixabayImageHit(img: PixabayImageHit, category: MediaAsset['category']): MediaAsset | null {
  if (!img.largeImageURL || !isHalalNatureAsset(img.tags)) return null;
  // Prefer img.previewURL (hosted on cdn.pixabay.com) to avoid pixabay.com/get 429 throttling on rapid grids
  const thumbSource = img.previewURL || img.webformatURL || img.largeImageURL;
  return {
    id: `pixabay-img-${img.id}`,
    type: 'image',
    category,
    title:
      img.tags
        ?.split(',')
        .slice(0, 3)
        .map((s) => s.trim())
        .join(' · ') || 'صورة طبيعية',
    url: `/api/proxy/media?url=${encodeURIComponent(img.largeImageURL)}`,
    previewUrl: `/api/proxy/media?url=${encodeURIComponent(thumbSource)}`,
    durationSec: 45,
    source: 'pixabay',
    aspectHint: img.imageHeight > img.imageWidth ? 'portrait' : 'landscape',
  };
}

async function fetchPixabayBatch(
  pixabayKey: string,
  q: string,
  category: MediaAsset['category'],
  page = 1,
  perPage = PIXABAY_PER_PAGE
): Promise<MediaAsset[]> {
  const results: MediaAsset[] = [];
  const safePerPage = Math.max(3, Math.min(PIXABAY_PER_PAGE, perPage));
  const [vidRes, imgRes] = await Promise.all([
    fetchWithTimeout(
      `https://pixabay.com/api/videos/?key=${encodeURIComponent(
        pixabayKey
      )}&q=${encodeURIComponent(q)}&category=nature&page=${page}&per_page=${safePerPage}&safesearch=true`,
      {},
      10000
    ).catch(() => null),
    fetchWithTimeout(
      `https://pixabay.com/api/?key=${encodeURIComponent(
        pixabayKey
      )}&q=${encodeURIComponent(q)}&image_type=photo&category=nature&page=${page}&per_page=${safePerPage}&safesearch=true`,
      {},
      10000
    ).catch(() => null),
  ]);

  if (vidRes && vidRes.ok) {
    try {
      const pxData = (await vidRes.json()) as { hits?: PixabayVideoHit[] };
      for (const h of pxData.hits || []) {
        const mapped = mapPixabayVideoHit(h, category);
        if (mapped) results.push(mapped);
      }
    } catch {
      // ignore parse error
    }
  } else if (vidRes) {
    console.warn('Pixabay video batch failed:', q, vidRes.status);
  }

  if (imgRes && imgRes.ok) {
    try {
      const imgData = (await imgRes.json()) as { hits?: PixabayImageHit[] };
      for (const img of imgData.hits || []) {
        const mapped = mapPixabayImageHit(img, category);
        if (mapped) results.push(mapped);
      }
    } catch {
      // ignore parse error
    }
  } else if (imgRes) {
    console.warn('Pixabay image batch failed:', q, imgRes.status);
  }

  return results;
}

async function loadPixabayMasterPool(): Promise<MediaAsset[]> {
  if (pixabayMasterPool && Date.now() - pixabayMasterPool.timestamp < PIXABAY_POOL_TTL_MS && pixabayMasterPool.items.length >= 200) {
    return pixabayMasterPool.items;
  }

  try {
    if (fs.existsSync(PIXABAY_POOL_CACHE_FILE)) {
      const stat = fs.statSync(PIXABAY_POOL_CACHE_FILE);
      if (Date.now() - stat.mtimeMs < PIXABAY_POOL_TTL_MS && stat.size > 50_000) {
        const raw = await fs.promises.readFile(PIXABAY_POOL_CACHE_FILE, 'utf8');
        const parsed = JSON.parse(raw) as MediaAsset[];
        const halalPool = Array.isArray(parsed) ? parsed.filter(isHalalPoolAsset) : [];
        if (halalPool.length >= 200) {
          pixabayMasterPool = { timestamp: stat.mtimeMs, items: halalPool };
          return halalPool;
        }
      }
    }
  } catch {
    // Rebuild from API
  }

  if (pixabayPoolLoadingPromise) {
    return pixabayPoolLoadingPromise;
  }

  const pixabayKey = (process.env.PIXABAY_API_KEY || '').trim();
  if (!pixabayKey) return [];

  pixabayPoolLoadingPromise = (async () => {
    const dedup = new Map<string, MediaAsset>();
    // 6 query-pages (12 requests) per wave keeps us well inside Pixabay's 100 requests/minute limit
    for (let i = 0; i < PIXABAY_MASTER_QUERIES.length; i += 6) {
      const wave = PIXABAY_MASTER_QUERIES.slice(i, i + 6);
      const batchResults = await Promise.all(
        wave.map((spec) => fetchPixabayBatch(pixabayKey, spec.q, spec.category, spec.page))
      );
      for (const list of batchResults) {
        for (const item of list) {
          if (!isHalalPoolAsset(item)) continue;
          if (!dedup.has(item.id)) {
            dedup.set(item.id, item);
          }
        }
      }
    }

    // Interleave videos & photos evenly so every browse page has rich variety
    const videos: MediaAsset[] = [];
    const photos: MediaAsset[] = [];
    for (const item of dedup.values()) {
      if (item.type === 'video') videos.push(item);
      else photos.push(item);
    }

    const interleaved: MediaAsset[] = [];
    let vi = 0;
    let pi = 0;
    while (vi < videos.length || pi < photos.length) {
      if (vi < videos.length) interleaved.push(videos[vi++]);
      if (vi < videos.length) interleaved.push(videos[vi++]);
      if (pi < photos.length) interleaved.push(photos[pi++]);
    }

    if (interleaved.length > 0) {
      pixabayMasterPool = { timestamp: Date.now(), items: interleaved };
      await fs.promises
        .writeFile(PIXABAY_POOL_CACHE_FILE, JSON.stringify(interleaved), 'utf8')
        .catch(() => {});
    }
    return interleaved;
  })();

  try {
    return await pixabayPoolLoadingPromise;
  } finally {
    pixabayPoolLoadingPromise = null;
  }
}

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

interface RawFawazHadith {
  hadithnumber?: number | string;
  arabicnumber?: number | string;
  text?: string;
  grades?: Array<{ name?: string; grade?: string }>;
}

const NARRATOR_NAME_RE =
  /عَنْ\s+([\u0600-\u06FF\u0650-\u065F\u0670\s]{3,28}?)\s*(?:رَضِيَ|رَضِىَ|رَضِي|قَالَ|قَالَتْ|قَالَت|أَنَّهُ|أَنَّهَا|أَنَّ|سَمِعْتُ|يَقُولُ|سَأَلَ|:)/;

// Words that never belong inside a narrator's name (they mark the matn / chain continuing).
const NON_NAME_TOKENS = /(قال|حدث|أخبر|سمع|عن|إلى|في|من|بن|سأل|روى|ذكر)/;

function stripTashkeel(text: string): string {
  return text.replace(/[\u064B-\u065F\u0670]/g, '');
}

function extractNarratorAndTitle(text: string, bookLabel: string, num: string): {
  narrator: string;
  title: string;
} {
  const clean = text.replace(/\s+/g, ' ').trim();

  // --- Narrator: only accept a short, name-like isnad segment; otherwise use the book label. ---
  let narrator = '';
  const m = clean.match(NARRATOR_NAME_RE);
  if (m && m[1]) {
    const candidate = stripTashkeel(m[1]).replace(/\s+/g, ' ').trim();
    const wordCount = candidate.split(' ').filter(Boolean).length;
    const barsName = NON_NAME_TOKENS.test(stripTashkeel(candidate).replace(/بن/g, ''));
    if (candidate.length >= 3 && candidate.length <= 26 && wordCount <= 5 && !barsName) {
      narrator = candidate;
    }
  }
  if (!narrator) narrator = `من ${bookLabel}`;

  // --- Title: prefer the matn (the actual saying) rather than the isnad chain. ---
  let matn = clean;
  const quoteIdx = clean.search(/[:»]|قال\s|قَالَ\s|قَالَتْ\s/);
  if (quoteIdx > 0 && quoteIdx < clean.length - 8) {
    matn = clean.slice(quoteIdx + 1).trim();
  }
  // Work on diacritic-free text so chain connectors match reliably, then drop them.
  const matnClean = stripTashkeel(matn)
    .replace(/^(?:و?حدثنا|و?حدثني|أخبرنا|أخبرني|عن|قال|قالت)\s+/, '')
    .replace(/^\W+/, '')
    .trim();
  const words = matnClean.split(' ').filter(Boolean).slice(0, 9).join(' ');
  const title = words.length > 60 ? `${words.slice(0, 60)}…` : words || `${bookLabel} — حديث ${num}`;
  return { narrator, title };
}

async function loadFawazHadithBook(bookId: FawazBookKey): Promise<HadithItem[]> {
  if (hadithMemoryCache.has(bookId)) {
    return hadithMemoryCache.get(bookId)!;
  }
  const inFlight = hadithLoadingPromises.get(bookId);
  if (inFlight) return inFlight;

  const task = (async () => {
    const meta = HADITH_BOOK_SOURCES[bookId];
    await fs.promises.mkdir(HADITH_CACHE_DIR, { recursive: true });
    const cacheFile = path.join(HADITH_CACHE_DIR, `${meta.edition}.json`);

    let rawJsonText: string | null = null;
    try {
      if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 2000) {
        rawJsonText = await fs.promises.readFile(cacheFile, 'utf8');
      }
    } catch {
      rawJsonText = null;
    }

    if (!rawJsonText) {
      const url = `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${meta.edition}.min.json`;
      const resp = await fetchWithTimeout(url, {}, 20000);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} for ${meta.edition}`);
      }
      rawJsonText = await resp.text();
      await fs.promises.writeFile(cacheFile, rawJsonText, 'utf8').catch(() => {});
    }

    const parsed = JSON.parse(rawJsonText) as { hadiths?: RawFawazHadith[] };
    const list = parsed.hadiths || [];
    const items: HadithItem[] = [];

    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const text = (h.text || '')
        .replace(/[\u200B-\u200F\u061C\uFEFF\u00A0]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (text.length < 18) continue;
      const num = String(h.hadithnumber ?? h.arabicnumber ?? i + 1);
      const gradeStr =
        bookId === 'bukhari'
          ? 'رواه البخاري (صحيح)'
          : bookId === 'muslim'
          ? 'رواه مسلم (صحيح)'
          : h.grades && h.grades.length > 0 && h.grades[0].grade
          ? `${h.grades[0].grade}`
          : `مخرج في ${meta.label}`;
      const { narrator, title } = extractNarratorAndTitle(text, meta.label, num);

      items.push({
        id: `${bookId}-${num}-${i}`,
        bookId,
        bookName: meta.label,
        number: num,
        title,
        text,
        narrator,
        grade: gradeStr,
        topics: [meta.label],
      });
    }

    hadithMemoryCache.set(bookId, items);
    return items;
  })();

  hadithLoadingPromises.set(bookId, task);
  try {
    return await task;
  } finally {
    hadithLoadingPromises.delete(bookId);
  }
}

interface RawSunnahJsonFile {
  chapters?: Array<{ id?: number; arabic?: string }>;
  hadiths?: Array<{ id?: number; idInBook?: number; chapterId?: number; arabic?: string }>;
}

async function loadExtraSunnahBook(bookId: ExtraSunnahBookKey): Promise<HadithItem[]> {
  if (hadithMemoryCache.has(bookId)) {
    return hadithMemoryCache.get(bookId)!;
  }
  const inFlight = hadithLoadingPromises.get(bookId);
  if (inFlight) return inFlight;

  const task = (async () => {
    const meta = EXTRA_SUNNAH_BOOK_SOURCES[bookId];
    await fs.promises.mkdir(HADITH_CACHE_DIR, { recursive: true });
    const cacheFile = path.join(HADITH_CACHE_DIR, `sunnah_${bookId}.json`);

    let rawJsonText: string | null = null;
    try {
      if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 2000) {
        rawJsonText = await fs.promises.readFile(cacheFile, 'utf8');
      }
    } catch {
      rawJsonText = null;
    }

    if (!rawJsonText) {
      const url = `https://cdn.jsdelivr.net/gh/AhmedBaset/hadith-json@main/db/by_book/${meta.path}`;
      const resp = await fetchWithTimeout(url, {}, 20000);
      if (!resp.ok) {
        throw new Error(`HTTP ${resp.status} for ${bookId}`);
      }
      rawJsonText = await resp.text();
      await fs.promises.writeFile(cacheFile, rawJsonText, 'utf8').catch(() => {});
    }

    const parsed = JSON.parse(rawJsonText) as RawSunnahJsonFile;
    const chapterMap = new Map<number, string>();
    for (const ch of parsed.chapters || []) {
      if (typeof ch.id === 'number' && ch.arabic) {
        chapterMap.set(ch.id, ch.arabic.replace(/[\u200B-\u200F\u061C\uFEFF\u00A0ـ]+/g, ' ').replace(/\s+/g, ' ').trim());
      }
    }

    const list = parsed.hadiths || [];
    const items: HadithItem[] = [];
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      const text = (h.arabic || '')
        .replace(/[\u200B-\u200F\u061C\uFEFF\u00A0]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      if (text.length < 18) continue;
      const num = String(h.idInBook ?? h.id ?? i + 1);
      const chapterName = (typeof h.chapterId === 'number' && chapterMap.get(h.chapterId)) || meta.label;
      const { narrator, title } = extractNarratorAndTitle(text, meta.label, num);

      items.push({
        id: `${bookId}-${num}-${i}`,
        bookId,
        bookName: meta.label,
        number: num,
        title,
        text,
        narrator,
        grade: meta.defaultGrade,
        topics: [meta.label, chapterName].filter(Boolean),
      });
    }

    hadithMemoryCache.set(bookId, items);
    return items;
  })();

  hadithLoadingPromises.set(bookId, task);
  try {
    return await task;
  } finally {
    hadithLoadingPromises.delete(bookId);
  }
}

async function loadHadeethEncSample(): Promise<HadithItem[]> {
  if (hadeethEncCache && Date.now() - hadeethEncCache.timestamp < 1000 * 60 * 60 * 6) {
    return hadeethEncCache.items;
  }

  const cacheFile = path.join(HADITH_CACHE_DIR, 'hadeethenc_cat.json');
  try {
    await fs.promises.mkdir(HADITH_CACHE_DIR, { recursive: true });
    if (fs.existsSync(cacheFile) && fs.statSync(cacheFile).size > 2000) {
      const parsed = JSON.parse(await fs.promises.readFile(cacheFile, 'utf8')) as HadithItem[];
      if (Array.isArray(parsed) && parsed.length > 50) {
        hadeethEncCache = { timestamp: Date.now(), items: parsed };
        return parsed;
      }
    }
  } catch {
    // rebuild
  }

  try {
    const catRes = await fetchWithTimeout(
      'https://hadeethenc.com/api/v1/categories/list/?language=ar',
      {},
      6000
    );
    if (!catRes.ok) return [];
    const cats = (await catRes.json()) as Array<{ id: string; title: string; hadeeths_count: string }>;
    const selectedCats = cats
      .filter((c) => Number(c.hadeeths_count || 0) >= 15)
      .slice(0, 16);

    const lists = await Promise.all(
      selectedCats.map(async (cat) => {
        try {
          const r = await fetchWithTimeout(
            `https://hadeethenc.com/api/v1/hadeeths/list/?language=ar&category_id=${encodeURIComponent(
              cat.id
            )}&page=1&per_page=100`,
            {},
            6500
          );
          if (!r.ok) return [];
          const json = (await r.json()) as {
            data?: Array<{ id: string; title: string }>;
          };
          return (json.data || []).map((entry) => ({
            id: `henc-${entry.id}`,
            bookId: 'hadeethenc' as HadithBookId,
            bookName: 'موسوعة الحديث النبوي',
            number: String(entry.id),
            title: entry.title,
            text: entry.title,
            narrator: `تصنيف: ${cat.title}`,
            grade: 'موسوعة الحديث المعتمدة',
            topics: [cat.title],
          }));
        } catch {
          return [];
        }
      })
    );

    const dedup = new Map<string, HadithItem>();
    for (const entry of lists.flat()) {
      if (!dedup.has(entry.id)) dedup.set(entry.id, entry);
    }
    const items = Array.from(dedup.values());
    if (items.length > 0) {
      hadeethEncCache = { timestamp: Date.now(), items };
      await fs.promises.writeFile(cacheFile, JSON.stringify(items), 'utf8').catch(() => {});
    }
    return items;
  } catch {
    return [];
  }
}

async function fetchHadeethEncDetail(id: string): Promise<string | null> {
  try {
    const r = await fetchWithTimeout(
      `https://hadeethenc.com/api/v1/hadeeths/one/?language=ar&id=${encodeURIComponent(id)}`,
      {},
      5000
    );
    if (!r.ok) return null;
    const json = (await r.json()) as { hadeeth?: string };
    return json.hadeeth?.trim() || null;
  } catch {
    return null;
  }
}

async function streamProxyWithRange(
  req: Request,
  res: Response,
  safeUrl: URL,
  fallbackContentType: string,
  timeoutMs: number
) {
  const headers: Record<string, string> = {};
  if (typeof req.headers.range === 'string') {
    headers['Range'] = req.headers.range;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  req.on('close', () => {
    clearTimeout(timeoutId);
    controller.abort();
  });

  try {
    const upstream = await fetch(safeUrl.toString(), {
      headers,
      signal: controller.signal,
    });
    clearTimeout(timeoutId);

    if (!upstream.ok && upstream.status !== 206) {
      res.status(upstream.status).end();
      return;
    }

    res.status(upstream.status);
    const passHeaders = [
      'content-type',
      'content-length',
      'content-range',
      'accept-ranges',
      'etag',
      'last-modified',
    ];
    for (const h of passHeaders) {
      const val = upstream.headers.get(h);
      if (val) res.setHeader(h, val);
    }
    if (!upstream.headers.get('content-type')) {
      res.setHeader('Content-Type', fallbackContentType);
    }
    if (!upstream.headers.get('accept-ranges')) {
      res.setHeader('Accept-Ranges', 'bytes');
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');

    if (upstream.body) {
      const nodeStream = Readable.fromWeb(upstream.body as unknown as NodeReadableStream);
      nodeStream.on('error', () => {
        if (!res.headersSent) res.status(502).end();
        else res.end();
      });
      nodeStream.pipe(res);
    } else {
      res.end();
    }
  } catch {
    clearTimeout(timeoutId);
    if (!res.headersSent) {
      res.status(502).json({ error: 'تعذر جلب الملف الخارجي' });
    } else {
      res.end();
    }
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '512kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      timestamp: Date.now(),
      pixabayConfigured: Boolean(process.env.PIXABAY_API_KEY),
      pixabayPoolCount: pixabayMasterPool?.items.length || 0,
      ttsConfigured: true,
      ttsEngine: 'edge-tts-free',
    });
  });

  // 0b. Accounts — server-backed so the same login works from any device reaching this server.
  app.post('/api/account/signup', async (req: Request, res: Response) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    if (username.length < 2 || password.length < 4) {
      res.status(400).json({ error: 'short' });
      return;
    }
    const accounts = await readAccounts();
    if (accounts.some((a) => a.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: 'exists' });
      return;
    }
    const salt = crypto.randomBytes(12).toString('hex');
    accounts.push({
      username,
      salt,
      hash: hashAccountPassword(password, salt),
      createdAt: new Date().toISOString(),
    });
    await writeAccounts(accounts);
    res.json({ ok: true, username });
  });

  app.post('/api/account/login', async (req: Request, res: Response) => {
    const username = String(req.body?.username || '').trim();
    const password = String(req.body?.password || '');
    if (username.length < 2 || password.length < 4) {
      res.status(400).json({ error: 'short' });
      return;
    }
    const accounts = await readAccounts();
    const account = accounts.find(
      (a) => a.username.toLowerCase() === username.toLowerCase()
    );
    if (!account || account.hash !== hashAccountPassword(password, account.salt)) {
      res.status(401).json({ error: 'wrong' });
      return;
    }
    res.json({ ok: true, username: account.username });
  });

  // 1. Surahs Catalog
  app.get('/api/quran/surahs', async (_req: Request, res: Response) => {
    res.json({ surahs: SURAHS_CATALOG });
  });

  // 2. Quran Verses + Continuous mp3quran.net Audio + Official Millisecond ayat_timing
  app.get('/api/quran/verses', async (req: Request, res: Response) => {
    const surahParam = Number(req.query.surah || 1);
    if (!Number.isInteger(surahParam) || surahParam < 1 || surahParam > 114) {
      res.status(400).json({ error: 'رقم السورة غير صالح' });
      return;
    }
    const reciterId = String(req.query.reciter || 'luhaidan');
    const includeTranslation = req.query.translation !== 'false';
    const translationLang = sanitizeTranslationLang(req.query.translationLang);

    const loaded = await loadFullSurahVerses(surahParam, reciterId, includeTranslation, translationLang);
    const surahMeta = loaded.surah;
    const rawFrom = Number(req.query.from);
    const rawTo = Number(req.query.to);
    const fromAyah = Math.max(
      1,
      Math.min(surahMeta.numberOfAyahs, Number.isFinite(rawFrom) ? Math.floor(rawFrom) : 1)
    );
    const toAyah = Math.max(
      fromAyah,
      Math.min(surahMeta.numberOfAyahs, Number.isFinite(rawTo) ? Math.floor(rawTo) : surahMeta.numberOfAyahs)
    );
    const verses = sliceAndCalibrateVerses(loaded.verses, fromAyah, toAyah);
    const totalDurationMs = verses.length > 0 ? verses[verses.length - 1].endMs : 0;

    res.json({
      surah: surahMeta,
      reciter: loaded.reciter,
      verses,
      surahAudioUrl: loaded.surahAudioUrl,
      totalDurationMs,
      // Reflect full-surah validation; estimated fallback timestamps are never "exact".
      exactTiming: loaded.exactTiming,
    });
  });

  // 2b. Whole Mushaf in one cached response (stable timings + fast loading)
  app.get('/api/quran/full', async (req: Request, res: Response) => {
    const reciterId = String(req.query.reciter || 'luhaidan');
    const translationLang = sanitizeTranslationLang(req.query.translationLang);
    try {
      const data = await loadFullMushafVerses(reciterId, translationLang);
      res.setHeader('Cache-Control', 'no-store');
      res.json(data);
    } catch {
      res.status(502).json({ error: 'تعذر تحميل المصحف كاملاً حالياً' });
    }
  });

  // 3. Hadith Library Stats (17 verified Sunni books = 51,000+ real Arabic hadiths)
  app.get('/api/hadith/stats', (_req: Request, res: Response) => {
    const bookCounts: Record<string, { label: string; count: number; loaded: boolean }> = {};
    let totalApprox = 0;
    for (const [key, meta] of Object.entries(HADITH_BOOK_SOURCES)) {
      const cached = hadithMemoryCache.get(key);
      const count = cached ? cached.length : meta.approxCount;
      totalApprox += count;
      bookCounts[key] = { label: meta.label, count, loaded: Boolean(cached) };
    }
    for (const [key, meta] of Object.entries(EXTRA_SUNNAH_BOOK_SOURCES)) {
      const cached = hadithMemoryCache.get(key);
      const count = cached ? cached.length : meta.approxCount;
      totalApprox += count;
      bookCounts[key] = { label: meta.label, count, loaded: Boolean(cached) };
    }
    res.json({ totalApprox, bookCounts });
  });

  // 4. Massive Authentic Arabic Hadith Search & Pagination (51,000+ hadiths across 17 verified Sunni books)
  app.get('/api/hadith/search', async (req: Request, res: Response) => {
    const book = String(req.query.book || 'all').trim();
    const rawQ = String(req.query.q || '').trim();
    const normQ = rawQ === 'الكل' ? '' : normalizeArabic(rawQ);
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.max(1, Math.min(100, Number(req.query.limit || 30)));
    const randomMode = req.query.random === 'true';

    let pool: HadithItem[] = [];

    try {
      if (book in HADITH_BOOK_SOURCES) {
        pool = await loadFawazHadithBook(book as FawazBookKey);
      } else if (book in EXTRA_SUNNAH_BOOK_SOURCES) {
        pool = await loadExtraSunnahBook(book as ExtraSunnahBookKey);
      } else if (book === 'hadeethenc') {
        const henc = await loadHadeethEncSample();
        pool = henc.length > 0 ? henc : CURATED_HADITHS;
      } else {
        // 'all' — load ALL 17 authentic Sunni collections in parallel (51,000+ real hadiths!)
        const [fawazArrays, extraArrays] = await Promise.all([
          Promise.all(
            ALL_HADITH_BOOK_KEYS.map((b) => loadFawazHadithBook(b).catch(() => [] as HadithItem[]))
          ),
          Promise.all(
            ALL_EXTRA_SUNNAH_BOOK_KEYS.map((b) =>
              loadExtraSunnahBook(b).catch(() => [] as HadithItem[])
            )
          ),
        ]);
        const combined = [...fawazArrays.flat(), ...extraArrays.flat()];
        // Put curated highlighted hadiths first when no search filter is active on page 1
        pool = normQ || randomMode ? combined : [...CURATED_HADITHS, ...combined];
      }
    } catch {
      pool = CURATED_HADITHS;
    }

    if (pool.length === 0) {
      pool = CURATED_HADITHS;
    }

    let filtered = pool;
    if (normQ) {
      const terms = normQ.split(' ').filter((t) => t.length >= 2);
      filtered = pool.filter((item) => {
        const hay = normalizeArabic(`${item.title} ${item.text} ${item.narrator} ${item.topics.join(' ')}`);
        if (terms.length <= 1) return hay.includes(normQ);
        return terms.every((term) => hay.includes(term));
      });
    }

    if (randomMode && filtered.length > limit) {
      const picked: HadithItem[] = [];
      const seen = new Set<number>();
      while (picked.length < limit && seen.size < filtered.length) {
        const idx = Math.floor(Math.random() * filtered.length);
        if (!seen.has(idx)) {
          seen.add(idx);
          picked.push(filtered[idx]);
        }
      }
      filtered = picked;
    }

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * limit;
    const slice = randomMode ? filtered : filtered.slice(startIdx, startIdx + limit);

    // Hydrate full hadith text for HadeethEnc entries inside the current page only
    const hydratedSlice = await Promise.all(
      slice.map(async (item) => {
        if (item.bookId === 'hadeethenc' && item.text === item.title) {
          const fullText = await fetchHadeethEncDetail(item.number);
          if (fullText) {
            return { ...item, text: fullText };
          }
        }
        return item;
      })
    );

    const libraryTotal =
      ALL_HADITH_BOOK_KEYS.reduce(
        (acc, k) => acc + (hadithMemoryCache.get(k)?.length || HADITH_BOOK_SOURCES[k].approxCount),
        0
      ) +
      ALL_EXTRA_SUNNAH_BOOK_KEYS.reduce(
        (acc, k) =>
          acc + (hadithMemoryCache.get(k)?.length || EXTRA_SUNNAH_BOOK_SOURCES[k].approxCount),
        0
      );

    res.json({
      hadiths: hydratedSlice,
      total,
      page: safePage,
      totalPages,
      hasMore: safePage < totalPages,
      libraryTotal,
    });
  });

  // 5. Massive Nature Backgrounds Pool (~1,000+ real Pixabay videos & photos, cached & paginated)
  app.get('/api/media/search', async (req: Request, res: Response) => {
    const rawQ = String(req.query.q || '').trim();
    const category = String(req.query.category || 'all').trim();
    const typeFilter = String(req.query.type || 'all').trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const randomMode = req.query.random === 'true';
    const limit = Math.max(1, Math.min(5000, Number(req.query.limit || (randomMode ? 20 : 5000))));

    const categoryToPixabayQuery: Record<string, string> = {
      طبيعة: 'nature',
      مطر: 'rain',
      بحر: 'ocean',
      سماء: 'sky',
      ليل: 'night',
      غيوم: 'clouds',
      شلال: 'waterfall',
      شلالات: 'waterfall',
      غابات: 'forest',
      جبال: 'mountains',
      صحراء: 'desert',
    };

    const masterPool = await loadPixabayMasterPool();
    const normalizedQ = rawQ.toLowerCase();
    const isGenericQuery =
      !normalizedQ ||
      normalizedQ === 'all' ||
      normalizedQ === 'nature' ||
      normalizedQ === 'calm nature' ||
      normalizedQ === 'calm nature landscape';
    const builtinSafeList = BUILTIN_MEDIA_ASSETS.filter((asset) => {
      const catOk = category === 'all' || asset.category === category;
      const typeOk = typeFilter === 'all' || asset.type === typeFilter;
      return catOk && typeOk;
    });

    if (isBlockedMediaQuery(rawQ)) {
      res.json({
        assets: builtinSafeList.length > 0 ? builtinSafeList : BUILTIN_MEDIA_ASSETS,
        totalHits: builtinSafeList.length,
        poolTotal: builtinSafeList.length,
        page: 1,
        totalPages: 1,
        hasMore: false,
        blockedQuery: true,
      });
      return;
    }

    let pool = masterPool;

    // If user typed a custom search phrase, filter master pool first and optionally augment with live Pixabay query
    if (!isGenericQuery) {
      const mappedTerm = (categoryToPixabayQuery[rawQ] || rawQ).toLowerCase();
      const terms = mappedTerm.split(/\s+/).filter((t) => t.length >= 2);
      const localMatches = masterPool.filter((item) => {
        const hay = `${item.title} ${item.category}`.toLowerCase();
        return terms.some((t) => hay.includes(t));
      });

      const pixabayKey = (process.env.PIXABAY_API_KEY || '').trim();
      if (localMatches.length < 18 && pixabayKey && page === 1 && !randomMode) {
        const liveMatches = await fetchPixabayBatch(
          pixabayKey,
          mappedTerm,
          (category === 'all' ? 'nature' : category) as MediaAsset['category'],
          1,
          100
        );
        const dedup = new Map<string, MediaAsset>();
        for (const item of [...liveMatches, ...localMatches]) {
          if (!dedup.has(item.id)) dedup.set(item.id, item);
        }
        pool = Array.from(dedup.values());
      } else {
        pool = localMatches;
      }
    } else if (category !== 'all') {
      pool = masterPool.filter((item) => item.category === category);
    }

    pool = pool.filter(isHalalPoolAsset);

    if (typeFilter === 'video' || typeFilter === 'image') {
      pool = pool.filter((item) => item.type === typeFilter);
    }

    if (randomMode && pool.length > limit) {
      const shuffled = [...pool];
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
      }
      const picked = shuffled.slice(0, limit);
      res.json({
        assets: picked,
        totalHits: pool.length,
        poolTotal: masterPool.length + BUILTIN_MEDIA_ASSETS.length,
        page: 1,
        totalPages: Math.max(1, Math.ceil(pool.length / limit)),
        hasMore: false,
      });
      return;
    }

    const totalHits = pool.length;
    const totalPages = Math.max(1, Math.ceil(totalHits / limit));
    const safePage = Math.min(page, totalPages);
    const startIdx = (safePage - 1) * limit;
    const pageItems = pool.slice(startIdx, startIdx + limit);

    const builtinFiltered = safePage === 1 && isGenericQuery ? builtinSafeList : [];

    const assets = [...pageItems, ...builtinFiltered];
    const hasMore = safePage < totalPages;

    res.json({
      assets: assets.length > 0 ? assets : safePage === 1 ? BUILTIN_MEDIA_ASSETS : [],
      totalHits: totalHits + (isGenericQuery ? BUILTIN_MEDIA_ASSETS.length : 0),
      poolTotal: masterPool.length + BUILTIN_MEDIA_ASSETS.length,
      page: safePage,
      totalPages,
      hasMore,
    });
  });

  // 6. 100% Free-Forever Natural Arabic Male TTS Endpoint (Microsoft Edge Neural TTS + Free Backup, zero API key)
  app.post('/api/tts/male', async (req: Request, res: Response) => {
    const rawText = String(req.body?.text || '').trim();
    const cleanedText = cleanTextForTts(rawText);
    const voiceInput = String(req.body?.voice || 'ar-SA-HamedNeural');
    const speed = String(req.body?.speed || 'medium');

    if (!cleanedText || cleanedText.length > 3500) {
      res.status(400).json({ error: 'نص الحديث فارغ أو طويل جداً' });
      return;
    }

    const mappedVoice = mapEdgeMaleVoice(voiceInput);
    // Natural crisp broadcast pacing (zero muffling, balanced Arabic cadence)
    const baseRate = speed === 'slow' ? '-8%' : speed === 'fast' ? '+12%' : '-2%';
    const voiceRateOffset = EDGE_VOICE_RATE[mappedVoice] || 0;
    const rate = voiceRateOffset
      ? `${parseInt(baseRate) + voiceRateOffset}%`
      : baseRate;
    const pitch = EDGE_VOICE_PITCH[mappedVoice] || '0Hz';

    await fs.promises.mkdir(TTS_CACHE_DIR, { recursive: true });
    const cacheHash = crypto
      .createHash('md5')
      .update(`edge_v3:${mappedVoice}:${rate}:${pitch}:${cleanedText}`)
      .digest('hex');
    const cachedFile = path.join(TTS_CACHE_DIR, `${cacheHash}.mp3`);

    if (fs.existsSync(cachedFile) && fs.statSync(cachedFile).size > 1000) {
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('X-TTS-Engine', 'edge-tts-free-cache');
      res.setHeader('X-TTS-Voice', mappedVoice);
      res.setHeader('Cache-Control', 'public, max-age=604800');
      fs.createReadStream(cachedFile).pipe(res);
      return;
    }

    try {
      const mp3Buffer = await synthesizeEdgeTtsFree(cleanedText, mappedVoice, rate, pitch);
      await fs.promises.writeFile(cachedFile, mp3Buffer).catch(() => {});
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('X-TTS-Engine', 'edge-tts-free');
      res.setHeader('X-TTS-Voice', mappedVoice);
      res.setHeader('Cache-Control', 'public, max-age=604800');
      res.send(mp3Buffer);
      return;
    } catch (edgeErr) {
      console.warn(`EdgeTTS failed for ${mappedVoice}, trying free backup:`, edgeErr);
    }

    // Permanent zero-key backup: chunked free Arabic TTS. It only has ONE voice, so it is
    // cached under its own key — never as the selected narrator's audio — otherwise every
    // voice would replay this same fallback recording for the next 7 days.
    try {
      const backupHash = crypto
        .createHash('md5')
        .update(`google_backup_v1:${cleanedText}`)
        .digest('hex');
      const backupFile = path.join(TTS_CACHE_DIR, `backup_${backupHash}.mp3`);
      let backupBuf: Buffer | null = null;
      if (fs.existsSync(backupFile) && fs.statSync(backupFile).size > 800) {
        backupBuf = await fs.promises.readFile(backupFile);
      } else {
        backupBuf = await synthesizeGoogleFreeFallback(cleanedText);
        if (backupBuf && backupBuf.length > 800) {
          await fs.promises.writeFile(backupFile, backupBuf).catch(() => {});
        }
      }
      if (backupBuf && backupBuf.length > 800) {
        res.setHeader('Content-Type', 'audio/mpeg');
        res.setHeader('X-TTS-Engine', 'free-ar-tts-backup');
        res.setHeader('X-TTS-Voice', mappedVoice);
        res.setHeader('Cache-Control', 'public, max-age=86400');
        res.send(backupBuf);
        return;
      }
    } catch (backupErr) {
      console.warn('Free Arabic TTS backup failed:', backupErr);
    }

    res.status(503).json({
      error: 'تعذر توليد الصوت حالياً، يرجى المحاولة مرة أخرى بعد لحظات.',
      fallback: 'webspeech',
      voice: mappedVoice,
    });
  });

  // 6b. Fast native Quran export engine (server-side canvas + ffmpeg)
  app.get('/api/export/capabilities', async (_req: Request, res: Response) => {
    const caps = await getQuranExportCapabilities();
    res.json(caps);
  });

  app.post('/api/export/quran', async (req: Request, res: Response) => {
    try {
      const job = await startQuranExportJob(req.body, {
        projectRoot: process.cwd(),
        workRoot: path.join(APP_TMP_ROOT, 'mishkat_exports'),
      });
      res.status(202).json(job);
    } catch (err) {
      const status =
        err instanceof ExportRequestError && err.code === 'NATIVE_UNAVAILABLE' ? 503 : 400;
      res.status(status).json({ error: err instanceof Error ? err.message : 'طلب تصدير غير صالح' });
    }
  });

  app.get('/api/export/quran/:id', (req: Request, res: Response) => {
    const job = getQuranExportJob(String(req.params.id || ''));
    if (!job) {
      res.status(404).json({ error: 'مهمة التصدير غير موجودة أو انتهت صلاحيتها' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store');
    res.json(job);
  });

  app.get('/api/export/quran/:id/file/:index', (req: Request, res: Response) => {
    const id = String(req.params.id || '');
    const index = Number(req.params.index);
    const file = getQuranExportFile(id, index);
    if (!file) {
      res.status(404).json({ error: 'الملف غير جاهز أو انتهت صلاحيته' });
      return;
    }
    const asciiFallback = `export-${String(index + 1).padStart(2, '0')}.mp4`;
    const encoded = encodeURIComponent(file.info.filename);
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encoded}`
    );
    res.setHeader('Cache-Control', 'no-store');
    res.sendFile(file.filePath, (err) => {
      if (err && !res.headersSent) res.status(404).end();
    });
  });

  app.delete('/api/export/quran/:id', (req: Request, res: Response) => {
    const cancelled = cancelQuranExportJob(String(req.params.id || ''));
    res.json({ ok: cancelled });
  });

  // 6c. Cloud export (GitHub Actions): long videos / full Mushaf render in the background on a
  // free ubuntu-latest runner instead of Vercel or the visitor's browser. Credentials are read
  // only from environment variables (GH_TOKEN / GH_REPO) — never written in code.
  app.post('/api/export/remote', async (req: Request, res: Response) => {
    if (!isRemoteRenderConfigured()) {
      res.status(503).json({ error: 'محرك التصدير السحابي غير مهيأ على هذا الخادم.' });
      return;
    }
    let request: NativeQuranExportRequest;
    try {
      request = buildQuranExportRequest(req.body);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'طلب تصدير غير صالح' });
      return;
    }
    const jobId = crypto.randomBytes(8).toString('hex');
    try {
      await dispatchRemoteRender(request, jobId);
    } catch (err) {
      console.error('[remote-export] dispatch failed:', err);
      res
        .status(502)
        .json({ error: 'تعذر تشغيل مهمة التصدير السحابية. تحقق من إعدادات GitHub ثم أعد المحاولة.' });
      return;
    }
    res.status(202).json({
      id: jobId,
      status: 'preparing',
      percent: 2,
      message: 'جاري إنشاء مهمة التصدير السحابية...',
      etaSeconds: null,
      totalParts: 0,
      currentPart: 0,
      totalFiles: 0,
      completedFiles: [],
      startedAt: Date.now(),
    });
  });

  app.get('/api/export/remote/:id', async (req: Request, res: Response) => {
    try {
      const status = await getRemoteRenderStatus(String(req.params.id || ''));
      res.setHeader('Cache-Control', 'no-store');
      res.json(status);
    } catch (err) {
      console.error('[remote-export] status failed:', err);
      res.status(502).json({ error: 'تعذر قراءة حالة مهمة التصدير السحابية.' });
    }
  });

  app.delete('/api/export/remote/:id', async (req: Request, res: Response) => {
    try {
      const ok = await cancelRemoteRender(String(req.params.id || ''));
      res.json({ ok });
    } catch {
      res.json({ ok: false });
    }
  });

  // 7. Range-Enabled CORS-Safe Audio Proxy (Allowlisted Quran CDNs only)
  app.get('/api/proxy/audio', async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url || '');
    const safeUrl = isSafeExternalUrl(rawUrl, ALLOWED_AUDIO_HOSTS);
    if (!safeUrl) {
      res.status(400).json({ error: 'رابط الصوت غير مصرح به' });
      return;
    }
    await streamProxyWithRange(req, res, safeUrl, 'audio/mpeg', 120000);
  });

  // 8. Range-Enabled CORS-Safe Media Proxy (Allowlisted Pixabay CDNs only)
  app.get('/api/proxy/media', async (req: Request, res: Response) => {
    const rawUrl = String(req.query.url || '');
    const safeUrl = isSafeExternalUrl(rawUrl, ALLOWED_MEDIA_HOSTS);
    if (!safeUrl) {
      res.status(400).json({ error: 'رابط الخلفية غير مصرح به' });
      return;
    }
    await streamProxyWithRange(req, res, safeUrl, 'application/octet-stream', 20000);
  });

  if (process.env.VERCEL) return app; // Vercel serves dist itself

  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        // Attach Vite's HMR WebSocket to this HTTP server so the browser connects on the
        // same origin/port. The default helper port (24678) is not exposed by the preview
        // proxy, which made @vite/client fail with "WebSocket closed without opened".
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`صانع الفيديوهات الإسلامية server listening on http://0.0.0.0:${PORT}`);
  });
  // Build the Pixabay background pool right away in dev so the first media request is instant
  if (process.env.NODE_ENV !== 'production' && (process.env.PIXABAY_API_KEY || '').trim()) {
    void loadPixabayMasterPool().catch(() => {});
  }
  return app;
}

const appReady = startServer();

// Vercel serverless entry
export default async function handler(req: Request, res: Response) {
  (await appReady)(req, res);
}
