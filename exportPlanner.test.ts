import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateEtaSeconds,
  formatEtaArabic,
  getResolutionDimensions,
  MAX_PART_DURATION_MS,
  MAX_SUPPORTED_DURATION_MS,
  planChunkedExport,
  planExportGroups,
  planExportParts,
  planSingleFileAllowed,
} from './exportPlanner';
import type { HadithSlide, QuranVerse } from '../types/studio';

function makeVerse(surahNumber: number, numberInSurah: number, startMs: number, durMs: number): QuranVerse {
  return {
    number: surahNumber * 1000 + numberInSurah,
    numberInSurah,
    surahNumber,
    surahName: `سورة ${surahNumber}`,
    text: 'نص',
    audioUrl: `/api/proxy/audio?url=surah-${surahNumber}`,
    surahAudioUrl: `/api/proxy/audio?url=surah-${surahNumber}`,
    surahStartMs: startMs,
    surahEndMs: startMs + durMs,
    durationMs: durMs,
    startMs,
    endMs: startMs + durMs,
  };
}

function buildTimeline(surahSpecs: Array<{ surah: number; ayahs: number; ayahMs: number }>): {
  verses: QuranVerse[];
  totalMs: number;
} {
  const verses: QuranVerse[] = [];
  let cursor = 0;
  for (const spec of surahSpecs) {
    for (let a = 1; a <= spec.ayahs; a++) {
      const v = makeVerse(spec.surah, a, cursor, spec.ayahMs);
      verses.push(v);
      cursor += spec.ayahMs;
    }
  }
  return { verses, totalMs: cursor };
}

function makeSlides(count: number, slideMs: number): { slides: HadithSlide[]; totalMs: number } {
  const slides: HadithSlide[] = [];
  let cursor = 0;
  for (let i = 0; i < count; i++) {
    slides.push({
      id: `slide-${i}`,
      hadithId: `h-${i}`,
      hadithTitle: 'حديث',
      text: 'حديث',
      spokenText: 'حديث',
      narrator: 'راوٍ',
      grade: 'صحيح',
      bookName: 'كتاب',
      slideIndex: 1,
      totalSlidesForHadith: 1,
      startMs: cursor,
      endMs: cursor + slideMs,
      durationMs: slideMs,
    });
    cursor += slideMs;
  }
  return { slides, totalMs: cursor };
}

test('getResolutionDimensions returns exact requested 1080p dimensions', () => {
  assert.deepEqual(
    { w: getResolutionDimensions('9:16').width, h: getResolutionDimensions('9:16').height },
    { w: 1080, h: 1920 }
  );
  assert.deepEqual(
    { w: getResolutionDimensions('16:9').width, h: getResolutionDimensions('16:9').height },
    { w: 1920, h: 1080 }
  );
  assert.deepEqual(
    { w: getResolutionDimensions('1:1').width, h: getResolutionDimensions('1:1').height },
    { w: 1080, h: 1080 }
  );
});

test('planChunkedExport slices the maximum supported duration into bounded chunks', () => {
  const chunks = planChunkedExport(MAX_SUPPORTED_DURATION_MS, 300_000); // 5-minute chunks
  assert.equal(chunks.length, Math.ceil(MAX_SUPPORTED_DURATION_MS / 300_000));
  assert.equal(chunks[0].startMs, 0);
  assert.equal(chunks[chunks.length - 1].endMs, MAX_SUPPORTED_DURATION_MS);
});

test('planExportParts preserves a full Mushaf timeline longer than 24 hours', () => {
  const fullMs = 25.5 * 60 * 60 * 1000;
  const ayahMs = Math.round(fullMs / (114 * 2));
  const specs = Array.from({ length: 114 }, (_, i) => ({
    surah: i + 1,
    ayahs: 2,
    ayahMs,
  }));
  const { verses } = buildTimeline(specs);
  const totalMs = 114 * 2 * ayahMs;
  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  assert.ok(parts.length >= 114);
  assert.equal(parts[parts.length - 1].endMs, totalMs);
  const groups = planExportGroups(parts, 'single');
  assert.equal(groups.length, 1);
  assert.equal(groups[0].filename, 'المصحف الكامل.mp4');
  assert.equal(groups[0].durationMs, totalMs);
});

test('calculateEtaSeconds and formatEtaArabic compute sensible remaining time', () => {
  assert.equal(calculateEtaSeconds(0.5, 500), null);
  assert.equal(calculateEtaSeconds(50, 10_000), 10);
  assert.equal(formatEtaArabic(75), '1 د 15 ث');
});

test('planExportParts keeps a full long surah (Al-Baqarah) as one MP4 part', () => {
  const { verses, totalMs } = buildTimeline([{ surah: 2, ayahs: 286, ayahMs: 23_700 }]);
  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  assert.equal(parts.length, 1);
  assert.equal(parts[0].startMs, 0);
  assert.equal(parts[0].endMs, totalMs);
  assert.equal(parts[0].filename, 'سورة البقرة.mp4');
  assert.equal(parts[0].surahNumber, 2);
});

test('planExportParts exports a multi-surah selection under 30 minutes as a single file', () => {
  const { verses, totalMs } = buildTimeline([
    { surah: 112, ayahs: 4, ayahMs: 5_000 },
    { surah: 113, ayahs: 5, ayahMs: 6_000 },
    { surah: 114, ayahs: 6, ayahMs: 7_000 },
  ]);
  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  assert.equal(parts.length, 1);
  assert.equal(parts[0].endMs, totalMs);
  assert.equal(parts[0].filename, 'سورة الإخلاص - سورة الناس.mp4');
});

test('planExportParts splits the full Mushaf into one MP4 per surah tiling the timeline', () => {
  const specs = Array.from({ length: 114 }, (_, i) => ({
    surah: i + 1,
    ayahs: 3,
    ayahMs: 60 * 1000, // 3 minutes per surah → 114 surahs = 5.7 hours (> 30 min single-file limit)
  }));
  const { verses, totalMs } = buildTimeline(specs);
  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  assert.equal(parts.length, 114);
  assert.equal(parts[0].startMs, 0);
  assert.equal(parts[parts.length - 1].endMs, totalMs);
  assert.equal(new Set(parts.map((p) => p.filename)).size, parts.length);
  for (let i = 1; i < parts.length; i++) {
    assert.equal(parts[i].startMs, parts[i - 1].endMs);
  }
  assert.equal(parts[0].filename, 'سورة الفاتحة.mp4');
  assert.equal(parts[1].filename, 'سورة البقرة.mp4');
  assert.equal(parts[113].filename, 'سورة الناس.mp4');
  for (const part of parts) {
    assert.ok(!/quran-\d/.test(part.filename));
  }
});

test('planExportGroups builds named layouts for separate, merged, and single files', () => {
  const specs = Array.from({ length: 30 }, (_, i) => ({
    surah: i + 1,
    ayahs: 2,
    ayahMs: 2 * 60 * 1000, // 4 minutes per surah → 2 hours total
  }));
  const { verses, totalMs } = buildTimeline(specs);
  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  assert.equal(parts.length, 30);

  const separate = planExportGroups(parts, 'separate');
  assert.equal(separate.length, 30);
  assert.equal(separate[0].filename, 'سورة الفاتحة.mp4');

  const grouped = planExportGroups(parts, 'grouped');
  assert.ok(grouped.length >= 3 && grouped.length < 30);
  assert.equal(grouped[0].filename, 'سورة الفاتحة - سورة الأعراف.mp4');
  assert.ok(grouped[0].durationMs <= 30 * 60 * 1000);
  assert.equal(new Set(grouped.map((g) => g.filename)).size, grouped.length);

  const single = planExportGroups(parts, 'single');
  assert.equal(single.length, 1);
  assert.equal(single[0].filename, 'سورة الفاتحة إلى سورة الروم - فيديو كامل.mp4');
  assert.equal(single[0].parts.length, 30);
});

test('planSingleFileAllowed blocks huge exports and allows short ones', () => {
  assert.equal(planSingleFileAllowed(10 * 60 * 1000, '1080p'), true);
  assert.equal(planSingleFileAllowed(10 * 60 * 60 * 1000, '1080p'), false);
});


test('planExportParts splits a surah longer than the per-file limit at ayah boundaries', () => {
  const ayahMs = 60_000;
  const { verses, totalMs } = buildTimeline([
    { surah: 2, ayahs: Math.ceil((MAX_PART_DURATION_MS * 2) / ayahMs), ayahMs },
  ]);
  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  assert.ok(parts.length >= 2);
  assert.equal(parts[0].startMs, 0);
  assert.equal(parts[parts.length - 1].endMs, totalMs);
  for (let i = 1; i < parts.length; i++) {
    assert.equal(parts[i].startMs, parts[i - 1].endMs);
  }
  assert.ok(parts[0].label.includes('الجزء 1'));
  assert.ok(parts[0].filename.includes('سورة البقرة'));
  assert.ok(parts[0].filename.includes('الجزء الأول'));
});

test('planExportParts slices a repeated Quran timeline into bounded parts', () => {
  const { verses, totalMs: cycleMs } = buildTimeline([{ surah: 1, ayahs: 7, ayahMs: 30_000 }]);
  const totalMs = cycleMs * 15; // 3.5 minute cycle × 15 ≈ 52.5 minutes
  const parts = planExportParts({
    mode: 'quran',
    verses,
    hadithSlides: [],
    totalDurationMs: totalMs,
  });
  assert.ok(parts.length >= 2);
  assert.equal(parts[0].startMs, 0);
  assert.equal(parts[parts.length - 1].endMs, totalMs);
  for (let i = 1; i < parts.length; i++) {
    assert.equal(parts[i].startMs, parts[i - 1].endMs);
  }
});

test('planExportParts splits long hadith sessions into bounded parts', () => {
  const { slides, totalMs } = makeSlides(20, 5 * 60 * 1000); // 100 minutes
  const parts = planExportParts({
    mode: 'hadith',
    verses: [],
    hadithSlides: slides,
    totalDurationMs: totalMs,
  });
  assert.ok(parts.length >= 4);
  assert.equal(parts[0].startMs, 0);
  assert.equal(parts[parts.length - 1].endMs, totalMs);
  for (let i = 1; i < parts.length; i++) {
    assert.equal(parts[i].startMs, parts[i - 1].endMs);
  }
});
