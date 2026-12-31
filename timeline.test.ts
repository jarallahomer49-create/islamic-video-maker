import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildHadithSeparatorText,
  buildHadithSequenceTimeline,
  cleanArabicHadithForSpeech,
  findActiveSlideAtTime,
  findActiveVerseAtTime,
  formatTimecode,
  getArabicHadithOrdinal,
  getBackgroundAtTime,
  normalizeArabicForSearch,
  recalibrateQuranTimeline,
  splitHadithIntoSlides,
} from './timeline';
import type { HadithItem, MediaAsset, QuranVerse } from '../types/studio';

test('formatTimecode formats hours up to 20+ hours accurately', () => {
  assert.equal(formatTimecode(0), '00:00:00');
  assert.equal(formatTimecode(65000), '00:01:05');
  assert.equal(formatTimecode(72_000_000), '20:00:00');
});

test('normalizeArabicForSearch removes diacritics and unifies letters', () => {
  assert.equal(normalizeArabicForSearch('إِنَّمَا الأَعْمَالُ'), 'انما الاعمال');
  assert.equal(normalizeArabicForSearch('الصَّدَقَةُ'), 'الصدقه');
});

test('recalibrateQuranTimeline and findActiveVerseAtTime synchronize ayahs accurately', () => {
  const verses: QuranVerse[] = Array.from({ length: 100 }, (_, i) => ({
    number: i + 1,
    numberInSurah: i + 1,
    surahNumber: 2,
    surahName: 'سورة البقرة',
    text: `آية ${i + 1}`,
    audioUrl: 'https://example.com/a.mp3',
    durationMs: 4000,
    startMs: 0,
    endMs: 0,
  }));

  const { verses: calibrated, totalDurationMs } = recalibrateQuranTimeline(verses);
  assert.equal(totalDurationMs, 400_000);
  assert.equal(calibrated[50].startMs, 200_000);
  assert.equal(calibrated[50].endMs, 204_000);

  const match = findActiveVerseAtTime(calibrated, 202_500);
  assert.equal(match.index, 50);
  assert.equal(match.verse?.numberInSurah, 51);
});

test('splitHadithIntoSlides breaks long hadith into balanced readable slides', () => {
  const sample: HadithItem = {
    id: 'h1',
    bookId: 'bukhari',
    bookName: 'صحيح البخاري',
    number: '1',
    title: 'الصدق',
    text: 'عَنْ عَبْدِ اللَّهِ بْنِ مَسْعُودٍ رَضِيَ اللَّهُ عَنْهُ قَالَ: قَالَ رَسُولُ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ: «إِنَّ الصِّدْقَ يَهْدِي إِلَى الْبِرِّ، وَإِنَّ الْبِرَّ يَهْدِي إِلَى الْجَنَّةِ، وَإِنَّ الرَّجُلَ لَيَصْدُقُ حَتَّى يَكُونَ صِدِّيقًا، وَإِنَّ الْكَذِبَ يَهْدِي إِلَى الْفُجُورِ».',
    narrator: 'ابن مسعود',
    grade: 'صحيح',
    topics: ['الصدق'],
  };

  const slides = splitHadithIntoSlides(sample, 'medium', 90);
  assert.ok(slides.length >= 2);
  for (const slide of slides) {
    assert.ok(slide.durationMs >= 3200);
    assert.ok(slide.text.length > 0);
  }

  const defaultSlides = splitHadithIntoSlides(sample, 'slow');
  // By default, inserts 1 separator slide ("الحديث الثاني") between the 2 hadiths
  const timeline = buildHadithSequenceTimeline([sample, sample], 'slow');
  assert.equal(timeline.slides.length, defaultSlides.length * 2 + 1);
  const sepSlide = timeline.slides.find((s) => s.kind === 'separator');
  assert.ok(sepSlide !== undefined);
  assert.equal(sepSlide?.text, 'الحديث الثاني');
  assert.ok(sepSlide?.spokenText?.includes('الثاني'));

  // With includeFirst: true, inserts both "الحديث الأول" and "الحديث الثاني"
  const withFirst = buildHadithSequenceTimeline([sample, sample], 'slow', {
    enabled: true,
    style: 'simple',
    includeFirst: true,
  });
  assert.equal(withFirst.slides.length, defaultSlides.length * 2 + 2);
  assert.equal(withFirst.slides[0].text, 'الحديث الأول');

  // With enabled: false, omits separators completely
  const noSep = buildHadithSequenceTimeline([sample, sample], 'slow', { enabled: false });
  assert.equal(noSep.slides.length, defaultSlides.length * 2);

  const mid = findActiveSlideAtTime(timeline.slides, timeline.totalDurationMs / 2);
  assert.ok(mid.slide !== null);
});

test('cleanArabicHadithForSpeech strips editorial clutter while preserving tashkeel', () => {
  const dirty = 'قَالَ\u200F رَسُولُ اللَّهِ ﷺ: «إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ» ((متفق عليه))';
  const cleaned = cleanArabicHadithForSpeech(dirty);
  assert.ok(!cleaned.includes('\u200F'));
  assert.ok(!cleaned.includes('«'));
  assert.ok(!cleaned.includes('متفق عليه'));
  assert.ok(cleaned.includes('صلى الله عليه وسلم'));
  assert.ok(cleaned.includes('الْأَعْمَالُ'));
  assert.ok(cleaned.endsWith('.'));
});

test('getArabicHadithOrdinal and buildHadithSeparatorText format ordinals naturally', () => {
  assert.equal(getArabicHadithOrdinal(1), 'الأول');
  assert.equal(getArabicHadithOrdinal(2), 'الثاني');
  assert.equal(getArabicHadithOrdinal(10), 'العاشر');
  assert.equal(getArabicHadithOrdinal(11), 'الحادي عشر');
  assert.equal(getArabicHadithOrdinal(20), 'العشرون');
  assert.equal(getArabicHadithOrdinal(25), 'الخامس والعشرون');
  assert.equal(getArabicHadithOrdinal(100), 'رقم 100');

  assert.equal(buildHadithSeparatorText(2, 'intro').displayTitle, 'الحديث الثاني');
  assert.ok(buildHadithSeparatorText(2, 'intro').spokenText.includes('وَالآنَ'));
  assert.equal(buildHadithSeparatorText(3, 'numbered').displayTitle, 'الحديث رقم 3');
});

test('getBackgroundAtTime handles all 4 playback modes over long videos', () => {
  const assets: MediaAsset[] = [
    {
      id: 'bg1',
      type: 'video',
      category: 'rain',
      title: 'Rain 1',
      url: 'procedural://rain-forest',
      previewUrl: '',
      durationSec: 30,
      source: 'procedural',
    },
    {
      id: 'bg2',
      type: 'video',
      category: 'rain',
      title: 'Rain 2',
      url: 'procedural://night-stars',
      previewUrl: '',
      durationSec: 20,
      source: 'procedural',
    },
  ];

  // single-hold stays on first background forever
  const held = getBackgroundAtTime(36_000_045, assets, 'single-hold');
  assert.equal(held.asset?.id, 'bg1');

  // full-continuous plays bg1 (0-30s), then bg2 (30-50s), then holds on last clip without repeating bg1
  const fc1 = getBackgroundAtTime(10_000, assets, 'full-continuous');
  const fc2 = getBackgroundAtTime(35_000, assets, 'full-continuous');
  const fcAfter = getBackgroundAtTime(60_000, assets, 'full-continuous');
  assert.equal(fc1.asset?.id, 'bg1');
  assert.equal(fc2.asset?.id, 'bg2');
  assert.equal(fc2.localTimeSec, 5);
  assert.equal(fcAfter.asset?.id, 'bg2');

  // auto-rotate cycles seamlessly
  const rotated = getBackgroundAtTime(35_000, assets, 'auto-rotate');
  assert.equal(rotated.asset?.id, 'bg2');
  assert.equal(rotated.localTimeSec, 5);

  // auto-extend divides totalDurationMs evenly across selected scenes
  const extendedFirst = getBackgroundAtTime(40_000, assets, 'auto-extend', 100_000);
  const extendedSecond = getBackgroundAtTime(60_000, assets, 'auto-extend', 100_000);
  assert.equal(extendedFirst.asset?.id, 'bg1');
  assert.equal(extendedSecond.asset?.id, 'bg2');
});
