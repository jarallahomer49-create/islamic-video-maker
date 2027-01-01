#!/usr/bin/env node
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

type JsonObject = Record<string, unknown>;
type TimingRead = { id: number; name?: string; rewaya?: string; folder_url?: string; soar_count?: number };
type ReciterMeta = {
  id: string; name: string; style: string; mp3QuranReadId: number; mp3QuranBaseUrl: string;
  islamicNetworkEdition?: string; everyAyahFolder?: string; quranComId?: number;
};

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTPUT = path.join(ROOT, 'src/data/verifiedReciters.json');
const RECITERS_URL = 'https://www.mp3quran.net/api/v3/reciters?language=ar';
const TIMING_READS_URL = 'https://www.mp3quran.net/api/v3/ayat_timing/reads';
const V4_RECITER_SEARCH = 'https://api.mp3quran.net/v4/reciters?q=';
const TARGET_COUNT = 50;
const REQUEST_TIMEOUT_MS = 15000;
const SURAH_AYAH_COUNTS = [
  7,286,200,176,120,165,206,75,129,109,123,111,43,52,99,128,111,110,98,135,
  112,78,118,64,77,227,93,88,69,60,34,30,73,54,45,83,182,88,75,85,54,53,89,
  59,37,35,38,29,18,45,60,49,62,55,78,96,29,22,24,13,14,11,11,18,12,12,30,
  52,52,44,28,28,20,56,40,31,50,40,46,42,29,19,36,25,22,17,19,26,30,20,15,
  21,11,8,8,19,5,8,8,11,11,8,3,9,5,4,7,3,6,3,5,4,5,6
] as const;

function object(value: unknown): JsonObject {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as JsonObject : {};
}
function rows(value: unknown): JsonObject[] {
  if (Array.isArray(value)) return value.map(object);
  const root = object(value);
  for (const key of ['reciters', 'reads', 'data', 'result', 'items']) {
    const candidate = root[key];
    if (Array.isArray(candidate)) return candidate.map(object);
    const nested = object(candidate);
    for (const nestedKey of ['reciters', 'reads', 'items']) {
      if (Array.isArray(nested[nestedKey])) return (nested[nestedKey] as unknown[]).map(object);
    }
  }
  return [];
}
async function getJson(url: string): Promise<unknown> {
  const response = await fetch(url, {
    headers: { accept: 'application/json', 'user-agent': 'islamic-video-maker-reciter-verifier/1.0' },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' while requesting ' + url);
  const data: unknown = await response.json();
  const errors = object(data).Errors;
  if (Array.isArray(errors) && errors.length) throw new Error('API error: ' + JSON.stringify(errors));
  return data;
}
function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}
function number(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}
function slug(value: string, id: number): string {
  const ascii = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return ascii ? ascii + '-' + id : 'mp3quran-read-' + id;
}
function moshafRows(reciter: JsonObject): JsonObject[] {
  return Array.isArray(reciter.moshaf) ? (reciter.moshaf as unknown[]).map(object) : [];
}
function getSurahSet(moshaf: JsonObject): Set<number> {
  const raw = moshaf.surah_list ?? moshaf.surahList ?? moshaf.suwar;
  const values = Array.isArray(raw) ? raw : String(raw ?? '').split(',');
  return new Set(values.map(number).filter((n) => Number.isInteger(n) && n >= 1 && n <= 114));
}
function isCompleteAudio(moshaf: JsonObject, timingRead: TimingRead): boolean {
  const ids = getSurahSet(moshaf);
  const count = number(moshaf.surah_total ?? moshaf.surah_count ?? timingRead.soar_count);
  return (ids.size === 114 || count === 114) &&
    Boolean(text(moshaf.server ?? moshaf.folder_url ?? timingRead.folder_url));
}
function timingRows(value: unknown): JsonObject[] {
  return Array.isArray(value) ? value.map(object) : [];
}
async function verifySurah(readId: number, surah: number): Promise<boolean> {
  const data = await getJson(
    'https://www.mp3quran.net/api/v3/ayat_timing?surah=' + surah + '&read=' + readId
  );
  const entries = timingRows(data).filter((row) => number(row.ayah) >= 1)
    .sort((a, b) => number(a.ayah) - number(b.ayah));
  if (entries.length !== SURAH_AYAH_COUNTS[surah - 1]) return false;
  let previousStart = -1;
  let previousEnd = -1;
  for (let index = 0; index < entries.length; index += 1) {
    const row = entries[index];
    const ayah = number(row.ayah);
    const start = number(row.start_time);
    const end = number(row.end_time);
    if (ayah !== index + 1 || !Number.isFinite(start) || !Number.isFinite(end)) return false;
    if (start < 0 || end <= start || start < previousStart || end < previousEnd) return false;
    previousStart = start;
    previousEnd = end;
  }
  return true;
}
async function verifyRead(readId: number): Promise<boolean> {
  // Confirm the official timing catalogue itself lists every surah for this read.
  const surahPayload = await getJson(
    'https://www.mp3quran.net/api/v3/ayat_timing/soar?read=' + readId
  );
  const availableSurahs = rows(surahPayload)
    .map((row) => number(row.id))
    .filter((id) => id >= 1 && id <= 114);
  if (new Set(availableSurahs).size !== 114) return false;

  let nextSurah = 1;
  let failed = false;
  const worker = async () => {
    while (!failed) {
      const surah = nextSurah++;
      if (surah > 114) return;
      try {
        if (!(await verifySurah(readId, surah))) { failed = true; return; }
      } catch { failed = true; return; }
    }
  };
  await Promise.all(Array.from({ length: 4 }, () => worker()));
  return !failed && nextSurah > 114;
}
function findMatchingMoshaf(reciter: JsonObject, readId: number): JsonObject | undefined {
  return moshafRows(reciter).find((item) =>
    number(item.id ?? item.moshaf_id ?? item.read_id) === readId
  );
}
async function checkBadrInV4(): Promise<boolean> {
  try {
    const result = await getJson(V4_RECITER_SEARCH + encodeURIComponent('بدر التركي'));
    const serialized = JSON.stringify(result);
    const found = serialized.includes('بدر التركي') || serialized.includes('Badr Al-Turki');
    console.log('Badr Al-Turki in API v4: ' + (found ? 'found' : 'not found in search response'));
    return found;
  } catch (error) {
    console.warn('Could not verify Badr Al-Turki in API v4:', error);
    return false;
  }
}
async function main(): Promise<void> {
  console.log('Fetching official mp3quran v3 reciters and timing-read catalogues...');
  const [recitersPayload, readsPayload] = await Promise.all([
    getJson(RECITERS_URL), getJson(TIMING_READS_URL),
  ]);
  const reciters = rows(recitersPayload);
  const reads = rows(readsPayload) as TimingRead[];
  if (!reciters.length || !reads.length) {
    throw new Error('The API returned an empty or unrecognized reciters/reads response.');
  }
  const reciterByReadId = new Map<number, { reciter: JsonObject; moshaf: JsonObject }>();
  for (const reciter of reciters) {
    for (const moshaf of moshafRows(reciter)) {
      const id = number(moshaf.id ?? moshaf.moshaf_id ?? moshaf.read_id);
      if (id) reciterByReadId.set(id, { reciter, moshaf });
    }
  }
  const reads114 = reads.filter((read) =>
    number(read.soar_count) === 114 && number(read.id) > 0 && Boolean(text(read.folder_url))
  );
  const badrV3 = reads114.filter((read) =>
    (text(read.name) + JSON.stringify(reciterByReadId.get(number(read.id))?.reciter ?? {}))
      .includes('بدر التركي')
  );
  const badrV4 = await checkBadrInV4();
  const orderedReads = [
    ...badrV3,
    ...reads114.filter((read) => !badrV3.some((badr) => number(badr.id) === number(read.id))),
  ];
  const verified: ReciterMeta[] = [];
  const seen = new Set<number>();
  for (const read of orderedReads) {
    const readId = number(read.id);
    if (seen.has(readId)) continue;
    seen.add(readId);
    const match = reciterByReadId.get(readId);
    const reciter = match?.reciter ?? {};
    const moshaf = match?.moshaf ?? {};
    if (match && !isCompleteAudio(moshaf, read)) continue;
    const name = text(reciter.name) || text(read.name);
    const baseUrl = text(moshaf.server ?? moshaf.folder_url ?? read.folder_url);
    if (!name || !baseUrl) continue;
    console.log('Checking all 114 surahs: ' + name + ' (read ' + readId + ')');
    if (!(await verifyRead(readId))) {
      console.log('  Rejected: incomplete or invalid ayah timing data.');
      continue;
    }
    verified.push({
      id: slug(name, readId),
      name,
      style: 'توقيت آيات رسمي مدقق — ' + (text(read.rewaya) || 'رواية موثقة'),
      mp3QuranReadId: readId,
      mp3QuranBaseUrl: baseUrl.endsWith('/') ? baseUrl : baseUrl + '/',
    });
    console.log('  Verified (' + verified.length + '/' + TARGET_COUNT + ')');
    if (verified.length >= TARGET_COUNT) break;
  }
  if (!verified.length) {
    throw new Error('No reciters passed full verification. Existing JSON was not changed.');
  }
  await mkdir(path.dirname(OUTPUT), { recursive: true });
  await writeFile(OUTPUT, JSON.stringify(verified, null, 2) + '\n', 'utf8');
  console.log('Wrote ' + verified.length + ' verified reciters to src/data/verifiedReciters.json.');
  console.log('Badr Al-Turki: v3 timing read ' + (badrV3.length ? 'listed' : 'not listed') +
    '; v4 ' + (badrV4 ? 'listed' : 'not listed') + '.');
  if (verified.length < TARGET_COUNT) {
    console.warn('Only ' + verified.length + ' reciters passed strict verification; no unverified entries were added.');
  }
}
main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
