import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ExportModal } from './components/ExportModal';
import { HadithStudioControls } from './components/HadithStudioControls';
import { LivePreviewCanvas } from './components/LivePreviewCanvas';
import { QuranStudioControls } from './components/QuranStudioControls';
import { TopBar } from './components/TopBar';
import { CURATED_HADITHS } from './data/hadithCatalog';
import { BUILTIN_MEDIA_ASSETS } from './data/mediaCatalog';
import {
  buildMp3QuranSurahUrl,
  FALLBACK_FATIHA_VERSES,
  RECITERS,
  SURAHS_CATALOG,
} from './data/quranCatalog';
import type {
  AmbientSoundType,
  BgLoopMode,
  ExportProgressState,
  HadithItem,
  HadithSeparatorStyle,
  MediaAsset,
  QuranQueueItem,
  QuranRepeatMode,
  QuranSelectionMode,
  QuranVerse,
  SpeechSpeed,
  StudioMode,
  VideoStyleSettings,
} from './types/studio';
import { AmbientSoundEngine } from './utils/ambientAudio';
import {
  buildHadithSeparatorText,
  buildHadithSequenceTimeline,
  cleanArabicHadithForSpeech,
  findActiveSlideAtTime,
  recalibrateQuranTimeline,
} from './utils/timeline';
import { canMergeQuranParts, runChunkedVideoExport } from './utils/videoExporter';
import {
  MAX_SUPPORTED_DURATION_MS,
  estimateExportBytes,
  estimateNativeExportBytes,
  planExportGroups,
  planExportParts,
  planSingleFileAllowed,
  type ExportLayout,
} from './utils/exportPlanner';
import {
  fetchNativeExportCapabilities,
  runNativeQuranExport,
} from './utils/nativeExporter';
import { runRemoteQuranExport } from './utils/remoteExporter';
import type { NativeQuranExportRequest } from './types/export';
import { MALE_ARABIC_VOICES } from './utils/voiceFilter';
import type { SavedVideoRecord } from './utils/localVideoStorage';
import { SavedVideosDrawer } from './components/SavedVideosDrawer';
import { deleteSavedVideoRecord, getSavedVideos, saveVideoRecord } from './utils/localVideoStorage';
import {
  getAuthRecord,
  logout,
  type AuthMode,
  type AuthRecord,
} from './utils/authStorage';
import { WelcomeAuth } from './components/WelcomeAuth';
import { getLangMeta, getUiStrings, type UiLangCode } from './utils/i18n';

// Official mp3quran.net ayat_timing ms values for Sheikh Muhammad al-Luhaidan (readId=107, Surah Al-Fatihah)
const LUHAIDAN_FATIHA_TIMINGS: Array<[number, number]> = [
  [0, 8937],
  [8937, 13020],
  [13020, 15068],
  [15068, 18300],
  [18300, 22830],
  [22830, 26910],
  [26910, 40530],
];

function buildInitialFatihaVerses(): QuranVerse[] {
  const reciter = RECITERS[0];
  const proxiedUrl = `/api/proxy/audio?url=${encodeURIComponent(
    buildMp3QuranSurahUrl(reciter.mp3QuranBaseUrl, 1)
  )}`;
  let cursor = 0;
  return FALLBACK_FATIHA_VERSES.map((v, idx) => {
    const [surahStartMs, surahEndMs] = LUHAIDAN_FATIHA_TIMINGS[idx] || [cursor, cursor + v.durationMs];
    const durationMs = Math.max(1000, surahEndMs - surahStartMs);
    const startMs = cursor;
    const endMs = startMs + durationMs;
    cursor = endMs;
    return {
      ...v,
      audioUrl: proxiedUrl,
      surahAudioUrl: proxiedUrl,
      surahStartMs,
      surahEndMs,
      durationMs,
      startMs,
      endMs,
    };
  });
}

export default function App() {
  const [mode, setMode] = useState<StudioMode>('quran');
  const [uiLang, setUiLang] = useState<UiLangCode>('ar');
  const langMeta = useMemo(() => getLangMeta(uiLang), [uiLang]);
  const ui = useMemo(() => getUiStrings(uiLang), [uiLang]);

  // Playback State
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isAudioLoading, setIsAudioLoading] = useState(false);
  const [currentTimeMs, setCurrentTimeMs] = useState(0);

  // Quran Studio State
  const [selectionMode, setSelectionMode] = useState<QuranSelectionMode>('single');
  const [surahStart, setSurahStart] = useState(1);
  const [surahEnd, setSurahEnd] = useState(1);
  const [fromAyah, setFromAyah] = useState(1);
  const [toAyah, setToAyah] = useState(7);
  const [quranQueue, setQuranQueue] = useState<QuranQueueItem[]>([
    { id: 'q-114', surahNumber: 114, fromAyah: 1, toAyah: 6 },
    { id: 'q-113', surahNumber: 113, fromAyah: 1, toAyah: 5 },
    { id: 'q-112', surahNumber: 112, fromAyah: 1, toAyah: 4 },
  ]);
  const [reciterId, setReciterId] = useState(RECITERS[0].id);
  const [quranRepeatMode, setQuranRepeatMode] = useState<QuranRepeatMode>('count');
  const [repeatCount, setRepeatCount] = useState(1);
  const [targetMinutes, setTargetMinutes] = useState(0);
  const [verses, setVerses] = useState<QuranVerse[]>(() => buildInitialFatihaVerses());
  const [isLoadingVerses, setIsLoadingVerses] = useState(false);
  const [isPreviewingReciter, setIsPreviewingReciter] = useState(false);

  // Hadith Studio State
  const [selectedBook, setSelectedBook] = useState('all');
  const [hadithSearchQuery, setHadithSearchQuery] = useState('');
  const [hadithResults, setHadithResults] = useState<HadithItem[]>(CURATED_HADITHS);
  const [hadithTotalResults, setHadithTotalResults] = useState(CURATED_HADITHS.length);
  const [hadithLibraryTotal, setHadithLibraryTotal] = useState(51111);
  const [hadithPage, setHadithPage] = useState(1);
  const [hadithTotalPages, setHadithTotalPages] = useState(1);
  const [isSearchingHadith, setIsSearchingHadith] = useState(false);
  const [hadithQueue, setHadithQueue] = useState<HadithItem[]>([CURATED_HADITHS[0], CURATED_HADITHS[1]]);
  const [hadithSeparatorEnabled, setHadithSeparatorEnabled] = useState(true);
  const [hadithSeparatorStyle, setHadithSeparatorStyle] = useState<HadithSeparatorStyle>('intro');
  const [hadithIncludeFirstSeparator, setHadithIncludeFirstSeparator] = useState(false);
  const [isPreviewingSeparator, setIsPreviewingSeparator] = useState(false);
  const [maleVoiceId, setMaleVoiceId] = useState(MALE_ARABIC_VOICES[0].id);
  const [isPreviewingVoice, setIsPreviewingVoice] = useState(false);
  const [isLoadingVoicePreview, setIsLoadingVoicePreview] = useState(false);
  const [speechSpeed, setSpeechSpeed] = useState<SpeechSpeed>('medium');
  const [ambientSound, setAmbientSound] = useState<AmbientSoundType>('none');

  // Media Backgrounds State (prioritizes moving HD videos first!)
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>(BUILTIN_MEDIA_ASSETS);
  const [selectedBackgrounds, setSelectedBackgrounds] = useState<MediaAsset[]>([
    BUILTIN_MEDIA_ASSETS[0],
    BUILTIN_MEDIA_ASSETS[1],
  ]);
  const [previewBgOverride, setPreviewBgOverride] = useState<MediaAsset | null>(null);
  const [bgLoopMode, setBgLoopMode] = useState<BgLoopMode>('auto-rotate');
  const [isSearchingMedia, setIsSearchingMedia] = useState(false);
  const [mediaTotalHits, setMediaTotalHits] = useState(0);
  const [mediaPoolTotal, setMediaPoolTotal] = useState(0);

  // Visual Style Settings (full color controls including black, reciter name, and 15-language translations)
  const [style, setStyle] = useState<VideoStyleSettings>({
    fontFamily: 'Amiri Quran',
    fontSize: 44,
    textColor: '#FFFFFF',
    metaTextColor: '#E7C873',
    translationColor: '#F4F1EA',
    shadowEnabled: true,
    strokeEnabled: false,
    position: 'center',
    overlayDarkness: 28,
    showCornerMeta: true,
    showReciterName: true,
    showTranslation: false,
    translationLang: 'en.sahih',
    aspectRatio: '16:9',
  });

  // Export Modal & Progress State
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [exportQuality, setExportQuality] = useState<'1080p' | '720p'>('1080p');
  const [exportLayout, setExportLayout] = useState<ExportLayout>('separate');
  const [nativeExportReady, setNativeExportReady] = useState(false);
  const [remoteExportReady, setRemoteExportReady] = useState(false);
  const [quranStepsDone, setQuranStepsDone] = useState<number[]>([]);
  const [hadithStepsDone, setHadithStepsDone] = useState<number[]>([]);

  useEffect(() => {
    let active = true;
    void fetchNativeExportCapabilities().then((caps) => {
      if (!active) return;
      setNativeExportReady(Boolean(caps.native));
      setRemoteExportReady(Boolean(caps.remote));
    });
    return () => {
      active = false;
    };
  }, []);

  const markQuranStep = useCallback((step: number) => {
    setQuranStepsDone((prev) => (prev.includes(step) ? prev : [...prev, step]));
  }, []);
  const markHadithStep = useCallback((step: number) => {
    setHadithStepsDone((prev) => (prev.includes(step) ? prev : [...prev, step]));
  }, []);
  const [exportState, setExportState] = useState<ExportProgressState>({
    status: 'idle',
    percent: 0,
    currentChunk: 0,
    totalChunks: 1,
    etaSeconds: null,
    message: '',
  });
  const exportAbortRef = useRef<AbortController | null>(null);

  // Local Storage Saved Videos State
  const [auth, setAuth] = useState<AuthRecord | null>(() => getAuthRecord());
  // Signed-in accounts get their own library scope; guests use the shared local library.
  const libraryScope = auth?.mode === 'account' ? auth.username : undefined;
  const [savedVideos, setSavedVideos] = useState<SavedVideoRecord[]>(() =>
    getSavedVideos(libraryScope)
  );
  const [isSavedDrawerOpen, setIsSavedDrawerOpen] = useState(false);

  useEffect(() => {
    setSavedVideos(getSavedVideos(libraryScope));
  }, [libraryScope]);

  // Persistent Audio Refs for zero-gap playback
  const quranAudioRef = useRef<HTMLAudioElement | null>(null);
  const quranCurrentSrcRef = useRef<string>('');
  const previewAudioRef = useRef<HTMLAudioElement | null>(null);
  const hadithAudioRef = useRef<HTMLAudioElement | null>(null);
  const hadithAudioCacheRef = useRef<Map<string, string>>(new Map());
  const hadithInFlightRef = useRef<Map<string, Promise<string | null>>>(new Map());
  const hadithPlaybackTokenRef = useRef<number>(0);
  const ambientEngineRef = useRef<AmbientSoundEngine | null>(null);
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const hadithTimeline = useMemo(
    () =>
      buildHadithSequenceTimeline(hadithQueue, speechSpeed, {
        enabled: hadithSeparatorEnabled,
        style: hadithSeparatorStyle,
        includeFirst: hadithIncludeFirstSeparator,
      }),
    [hadithQueue, speechSpeed, hadithSeparatorEnabled, hadithSeparatorStyle, hadithIncludeFirstSeparator]
  );

  const quranBaseMs = useMemo(
    () => (verses.length > 0 ? verses[verses.length - 1].endMs : 0),
    [verses]
  );

  const totalDurationMs =
    mode === 'quran'
      ? quranRepeatMode === 'count'
        ? quranBaseMs * Math.max(1, repeatCount)
        : targetMinutes > 0
        ? Math.max(quranBaseMs, Math.round(targetMinutes * 60 * 1000))
        : quranBaseMs
      : hadithTimeline.totalDurationMs;

  const nativeUsable = nativeExportReady && mode === 'quran';
  // Long exports on a serverless host (Vercel) are offloaded to a background GitHub Actions runner.
  const cloudUsable = !nativeUsable && remoteExportReady && mode === 'quran';
  // Any server-side engine (local ffmpeg or GitHub Actions) renders a complete Mushaf as one file.
  const serverExportUsable = nativeUsable || cloudUsable;

  const effectiveExportStyle = style;

  const exportPlanPreview = useMemo(() => {
    const parts = planExportParts({
      mode,
      verses,
      hadithSlides: hadithTimeline.slides,
      totalDurationMs,
    });
    const browserMergeable = canMergeQuranParts({
      mode,
      verses,
      totalDurationMs,
      parts,
    });
    const mergeable = serverExportUsable ? parts.length > 1 : browserMergeable;
    const mergedGroups = mergeable ? planExportGroups(parts, 'grouped') : [];
    const estimatedBytes = serverExportUsable
      ? estimateNativeExportBytes(totalDurationMs, exportQuality)
      : estimateExportBytes(totalDurationMs, exportQuality);
    const estimatedMb = estimatedBytes / (1024 * 1024);
    const estimatedSizeText = ui.isArabic
      ? estimatedMb >= 1024
        ? `${(estimatedMb / 1024).toFixed(1)} جيجابايت`
        : `${Math.max(1, Math.round(estimatedMb))} ميجابايت`
      : estimatedMb >= 1024
      ? `${(estimatedMb / 1024).toFixed(1)} GB`
      : `${Math.max(1, Math.round(estimatedMb))} MB`;
    const singleAllowed = serverExportUsable
      ? totalDurationMs <= MAX_SUPPORTED_DURATION_MS
      : mergeable && planSingleFileAllowed(totalDurationMs, exportQuality);
    return {
      count: parts.length,
      labels: parts.slice(0, 12).map((p) => (ui.isArabic ? p.label : p.labelEn)),
      longExport: parts.length > 1 && totalDurationMs > 45 * 60 * 1000,
      mergeable,
      mergedCount: mergedGroups.length,
      singleAllowed,
      estimatedSizeText,
    };
  }, [mode, verses, hadithTimeline.slides, totalDurationMs, ui.isArabic, exportQuality, serverExportUsable]);

  const effectiveExportLayout: ExportLayout =
    !exportPlanPreview.mergeable ||
    (exportLayout === 'single' && !exportPlanPreview.singleAllowed)
      ? 'separate'
      : exportLayout;

  const expectedExportFiles =
    !exportPlanPreview.mergeable
      ? exportPlanPreview.count
      : effectiveExportLayout === 'single'
      ? 1
      : effectiveExportLayout === 'grouped'
      ? exportPlanPreview.mergedCount ?? exportPlanPreview.count
      : exportPlanPreview.count;

  const quranStepsReady = [1, 2, 3, 4].every((s) => quranStepsDone.includes(s));
  const hadithStepsReady = [1, 2, 3].every((s) => hadithStepsDone.includes(s));
  const stepsReadyForMode = mode === 'quran' ? quranStepsReady : hadithStepsReady;
  const contentReadyForExport =
    mode === 'quran'
      ? !isLoadingVerses && verses.length > 0
      : hadithTimeline.slides.length > 0;
  const canOpenExport = stepsReadyForMode && contentReadyForExport;

  const openExportSafely = () => {
    if (canOpenExport) setIsExportOpen(true);
  };

  const updateStyle = useCallback((patch: Partial<VideoStyleSettings>) => {
    setStyle((prev) => ({ ...prev, ...patch }));
  }, []);

  const stopAllAudio = useCallback(() => {
    if (quranAudioRef.current) {
      quranAudioRef.current.pause();
    }
    if (hadithAudioRef.current) {
      hadithAudioRef.current.pause();
    }
    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewingReciter(false);
      setIsPreviewingVoice(false);
    }
    ambientEngineRef.current?.stop();
    setIsAudioLoading(false);
  }, []);

  // Switch studio mode cleanly
  const handleModeChange = (nextMode: StudioMode) => {
    stopAllAudio();
    hadithPlaybackTokenRef.current += 1;
    setIsPlaying(false);
    setCurrentTimeMs(0);
    setMode(nextMode);
    setStyle((prev) => ({
      ...prev,
      fontFamily: nextMode === 'quran' ? 'Amiri Quran' : 'Cairo',
      fontSize: nextMode === 'quran' ? 44 : 38,
    }));
  };

  // Load ALL nature backgrounds directly (zero pagination / zero Load More buttons)
  const fetchAllMedia = useCallback(
    async (q: string, category: string, typeFilter: 'all' | 'video' | 'image') => {
      setIsSearchingMedia(true);
      try {
        const res = await fetch(
          `/api/media/search?q=${encodeURIComponent(q)}&category=${encodeURIComponent(
            category
          )}&type=${encodeURIComponent(typeFilter)}&page=1&limit=5000`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            assets: MediaAsset[];
            totalHits?: number;
            poolTotal?: number;
          };
          const incoming = data.assets || [];
          setMediaTotalHits(data.totalHits || incoming.length);
          if (data.poolTotal) setMediaPoolTotal(data.poolTotal);
          if (incoming.length > 0) {
            setMediaAssets(incoming);
          }
        }
      } catch {
        // Keep current assets
      } finally {
        setIsSearchingMedia(false);
      }
    },
    []
  );

  // Auto-load the whole nature pool (videos + photos) immediately on mount
  useEffect(() => {
    void fetchAllMedia('calm nature', 'all', 'all');
  }, [fetchAllMedia]);

  // Sync document dir & lang when user switches UI language
  useEffect(() => {
    document.documentElement.dir = langMeta.dir;
    document.documentElement.lang = langMeta.code;
  }, [langMeta]);

  const handleUiLangChange = (nextLang: UiLangCode) => {
    setUiLang(nextLang);
    const meta = getLangMeta(nextLang);
    if (nextLang !== 'ar') {
      setStyle((prev) => ({
        ...prev,
        translationLang: meta.quranEdition,
        showTranslation: true,
      }));
    }
  };

  const handleSearchMedia = (
    q: string,
    category: string,
    typeFilter: 'all' | 'video' | 'image' = 'all'
  ) => {
    void fetchAllMedia(q, category, typeFilter);
  };

  const handleAddRandomVideos = async (count: number) => {
    setIsSearchingMedia(true);
    try {
      const res = await fetch(`/api/media/search?random=true&type=video&limit=${count}`);
      if (res.ok) {
        const data = (await res.json()) as { assets: MediaAsset[]; poolTotal?: number };
        if (data.poolTotal) setMediaPoolTotal(data.poolTotal);
        if (data.assets?.length) {
          setSelectedBackgrounds((prev) => {
            const seen = new Set(prev.map((p) => p.id));
            return [...prev, ...data.assets.filter((a) => !seen.has(a.id))];
          });
        }
      }
    } catch {
      // Ignore transient error
    } finally {
      setIsSearchingMedia(false);
    }
  };

  const handleSelectAllVisible = () => {
    setSelectedBackgrounds((prev) => {
      const seen = new Set(prev.map((p) => p.id));
      return [...prev, ...mediaAssets.filter((a) => !seen.has(a.id))];
    });
  };

  // Search Hadith Library (51,000+ real authentic Arabic hadiths across 17 Sunni books)
  const handleSearchHadith = useCallback(async (book: string, q: string, page = 1, random = false) => {
    setIsSearchingHadith(true);
    try {
      const res = await fetch(
        `/api/hadith/search?book=${encodeURIComponent(book)}&q=${encodeURIComponent(
          q
        )}&page=${page}&limit=30${random ? '&random=true' : ''}`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          hadiths: HadithItem[];
          total: number;
          page: number;
          totalPages: number;
          libraryTotal?: number;
        };
        setHadithResults(data.hadiths || []);
        setHadithTotalResults(data.total || 0);
        setHadithPage(data.page || 1);
        setHadithTotalPages(data.totalPages || 1);
        if (data.libraryTotal) setHadithLibraryTotal(data.libraryTotal);
      }
    } catch {
      // Keep existing results
    } finally {
      setIsSearchingHadith(false);
    }
  }, []);

  // Load real hadith catalog when entering Hadith mode
  useEffect(() => {
    if (mode === 'hadith' && hadithTotalPages <= 1 && hadithResults.length <= CURATED_HADITHS.length) {
      void handleSearchHadith(selectedBook, hadithSearchQuery, 1);
    }
  }, [mode, selectedBook, hadithSearchQuery, hadithTotalPages, hadithResults.length, handleSearchHadith]);

  // Load Quran verses with official mp3quran.net continuous surah audio & exact ayat_timing
  useEffect(() => {
    let cancelled = false;

    async function loadQuranRange() {
      setIsLoadingVerses(true);
      setIsPlaying(false);
      setCurrentTimeMs(0);
      quranCurrentSrcRef.current = '';
      if (quranAudioRef.current) quranAudioRef.current.pause();

      try {
        if (selectionMode === 'single') {
          const res = await fetch(
            `/api/quran/verses?surah=${surahStart}&from=${fromAyah}&to=${toAyah}&reciter=${encodeURIComponent(
              reciterId
            )}&translation=true&translationLang=${encodeURIComponent(style.translationLang || 'en.sahih')}`
          );
          if (!res.ok) throw new Error('Failed');
          const data = (await res.json()) as { verses: QuranVerse[] };
          if (!cancelled && data.verses?.length > 0) {
            setVerses(data.verses);
          }
        } else if (selectionMode === 'custom') {
          const allVerses: QuranVerse[] = [];
          for (const item of quranQueue) {
            const res = await fetch(
              `/api/quran/verses?surah=${item.surahNumber}&from=${item.fromAyah}&to=${item.toAyah}&reciter=${encodeURIComponent(
                reciterId
              )}&translation=true&translationLang=${encodeURIComponent(style.translationLang || 'en.sahih')}`
            );
            if (res.ok) {
              const data = (await res.json()) as { verses: QuranVerse[] };
              allVerses.push(...(data.verses || []));
            }
          }
          const { verses: calibrated } = recalibrateQuranTimeline(allVerses);
          if (!cancelled && calibrated.length > 0) {
            setVerses(calibrated);
          }
        } else if (selectionMode === 'full-mushaf') {
          const res = await fetch(
            `/api/quran/full?reciter=${encodeURIComponent(
              reciterId
            )}&translationLang=${encodeURIComponent(style.translationLang || 'en.sahih')}`
          );
          if (!res.ok) throw new Error('Failed');
          const data = (await res.json()) as { verses: QuranVerse[] };
          if (!cancelled && data.verses?.length > 0) {
            setVerses(data.verses);
          }
        } else {
          const startS = surahStart;
          const endS = surahEnd;
          const reciter = RECITERS.find((r) => r.id === reciterId) || RECITERS[0];

          const surahNumbers: number[] = [];
          for (let s = startS; s <= endS; s++) surahNumbers.push(s);
          const surahResults: QuranVerse[][] = surahNumbers.map(() => []);

          const buildSurahPlaceholder = (surahNumber: number): QuranVerse[] => {
            const meta = SURAHS_CATALOG.find((x) => x.number === surahNumber);
            if (!meta) return [];
            const rawSurahUrl = buildMp3QuranSurahUrl(reciter.mp3QuranBaseUrl, surahNumber);
            const proxiedSurahUrl = `/api/proxy/audio?url=${encodeURIComponent(rawSurahUrl)}`;
            let sc = 0;
            const fallbackVerses: QuranVerse[] = [];
            for (let a = 1; a <= meta.numberOfAyahs; a++) {
              const dur = 7500;
              fallbackVerses.push({
                number: surahNumber * 1000 + a,
                numberInSurah: a,
                surahNumber,
                surahName: meta.name,
                text: `${meta.name} — الآية ${a}`,
                audioUrl: proxiedSurahUrl,
                surahAudioUrl: proxiedSurahUrl,
                surahStartMs: sc,
                surahEndMs: sc + dur,
                durationMs: dur,
                startMs: 0,
                endMs: 0,
              });
              sc += dur;
            }
            return fallbackVerses;
          };

          let nextIdx = 0;
          const worker = async () => {
            while (nextIdx < surahNumbers.length) {
              const myIdx = nextIdx;
              nextIdx += 1;
              const s = surahNumbers[myIdx];
              const meta = SURAHS_CATALOG.find((x) => x.number === s);
              if (!meta) continue;
              try {
                const res = await fetch(
                  `/api/quran/verses?surah=${s}&from=1&to=${meta.numberOfAyahs}&reciter=${encodeURIComponent(
                    reciterId
                  )}&translation=true&translationLang=${encodeURIComponent(style.translationLang || 'en.sahih')}`
                );
                if (res.ok) {
                  const data = (await res.json()) as { verses: QuranVerse[] };
                  surahResults[myIdx] = data.verses || [];
                }
              } catch {
                surahResults[myIdx] = [];
              }
              if (surahResults[myIdx].length === 0) {
                surahResults[myIdx] = buildSurahPlaceholder(s);
              }
            }
          };

          await Promise.all(
            Array.from({ length: Math.min(4, surahNumbers.length) }, () => worker())
          );

          const { verses: calibrated } = recalibrateQuranTimeline(surahResults.flat());
          if (!cancelled && calibrated.length > 0) {
            setVerses(calibrated);
          }
        }
      } catch {
        // Keep current verses
      } finally {
        if (!cancelled) setIsLoadingVerses(false);
      }
    }

    void loadQuranRange();
    return () => {
      cancelled = true;
    };
  }, [selectionMode, quranQueue, surahStart, surahEnd, fromAyah, toAyah, reciterId, style.translationLang]);

  const handleAddQueueItem = (surahNumber: number, f: number, t: number) => {
    const meta = SURAHS_CATALOG.find((s) => s.number === surahNumber) || SURAHS_CATALOG[0];
    const safeF = Math.max(1, Math.min(meta.numberOfAyahs, f || 1));
    const safeT = Math.max(safeF, Math.min(meta.numberOfAyahs, t || meta.numberOfAyahs));
    setQuranQueue((prev) => [
      ...prev,
      { id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, surahNumber, fromAyah: safeF, toAyah: safeT },
    ]);
  };

  const handleRemoveQueueItem = (id: string) => {
    setQuranQueue((prev) => (prev.length > 1 ? prev.filter((item) => item.id !== id) : prev));
  };

  const handleMoveQueueItem = (id: string, direction: 'up' | 'down') => {
    setQuranQueue((prev) => {
      const idx = prev.findIndex((item) => item.id === id);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  const handleSurahRangeChange = (startS: number, endS: number) => {
    const meta = SURAHS_CATALOG.find((s) => s.number === startS) || SURAHS_CATALOG[0];
    setSurahStart(startS);
    setSurahEnd(Math.max(startS, endS));
    setFromAyah(1);
    setToAyah(meta.numberOfAyahs);
  };

  const handleAyahRangeChange = (from: number, to: number) => {
    const meta = SURAHS_CATALOG.find((s) => s.number === surahStart) || SURAHS_CATALOG[0];
    const safeFrom = Math.max(1, Math.min(meta.numberOfAyahs, from || 1));
    const safeTo = Math.max(safeFrom, Math.min(meta.numberOfAyahs, to || safeFrom));
    setFromAyah(safeFrom);
    setToAyah(safeTo);
  };

  const handleFullSurahClick = () => {
    const meta = SURAHS_CATALOG.find((s) => s.number === surahStart) || SURAHS_CATALOG[0];
    setFromAyah(1);
    setToAyah(meta.numberOfAyahs);
  };

  // Preview Reciter using genuine mp3quran.net continuous Surah 1 MP3
  const handlePreviewReciter = (rId: string) => {
    if (isPreviewingReciter && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewingReciter(false);
      return;
    }
    const reciter = RECITERS.find((r) => r.id === rId) || RECITERS[0];
    if (previewAudioRef.current) previewAudioRef.current.pause();
    if (quranAudioRef.current) quranAudioRef.current.pause();
    setIsPlaying(false);

    const sampleUrl = `/api/proxy/audio?url=${encodeURIComponent(
      buildMp3QuranSurahUrl(reciter.mp3QuranBaseUrl, 1)
    )}`;
    const audio = new Audio(sampleUrl);
    previewAudioRef.current = audio;
    setIsPreviewingReciter(true);
    audio.onended = () => setIsPreviewingReciter(false);
    audio.onerror = () => setIsPreviewingReciter(false);
    void audio.play().catch(() => setIsPreviewingReciter(false));
  };

  // Cached & deduplicated free-forever Arabic male Edge Neural TTS loader
  const fetchMaleTtsBlobUrl = useCallback(
    async (text: string, voiceOptionId: string, speed: SpeechSpeed): Promise<string | null> => {
      const voiceMeta =
        MALE_ARABIC_VOICES.find((v) => v.id === voiceOptionId) || MALE_ARABIC_VOICES[0];
      const key = `${voiceMeta.id}:${speed}:${text}`;
      const existing = hadithAudioCacheRef.current.get(key);
      if (existing) return existing;

      const inFlight = hadithInFlightRef.current.get(key);
      if (inFlight) return inFlight;

      const task = (async () => {
        try {
          const res = await fetch('/api/tts/male', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text,
              voice: voiceMeta.edgeVoice,
              stylePrompt: voiceMeta.stylePrompt,
              speed,
            }),
          });
          if (res.ok && res.headers.get('content-type')?.includes('audio')) {
            const blob = await res.blob();
            if (blob.size > 1000) {
              const url = URL.createObjectURL(blob);
              hadithAudioCacheRef.current.set(key, url);
              return url;
            }
          }
          return null;
        } catch {
          return null;
        } finally {
          hadithInFlightRef.current.delete(key);
        }
      })();

      hadithInFlightRef.current.set(key, task);
      return task;
    },
    []
  );

  // Preview Flagship Male Hadith Narrator
  const handlePreviewMaleVoice = async () => {
    if (isPreviewingVoice && previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewingVoice(false);
      return;
    }
    if (hadithAudioRef.current) hadithAudioRef.current.pause();
    setIsPlaying(false);
    setIsLoadingVoicePreview(true);

    const sample =
      hadithQueue[0]?.text.slice(0, 180) ||
      'عَنْ عُمَرَ بْنِ الْخَطَّابِ رَضِيَ اللَّهُ عَنْهُ قَالَ: سَمِعْتُ رَسُولَ اللَّهِ صَلَّى اللَّهُ عَلَيْهِ وَسَلَّمَ يَقُولُ: إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ، وَإِنَّمَا لِكُلِّ امْرِئٍ مَا نَوَى.';

    const url = await fetchMaleTtsBlobUrl(sample, maleVoiceId, speechSpeed);
    setIsLoadingVoicePreview(false);
    if (!url) return;

    const audio = new Audio(url);
    previewAudioRef.current = audio;
    setIsPreviewingVoice(true);
    audio.onended = () => setIsPreviewingVoice(false);
    audio.onerror = () => setIsPreviewingVoice(false);
    void audio.play().catch(() => setIsPreviewingVoice(false));
  };

  // Preview Arabic Ordinal Separator Phrase ("والآن مع الحديث الثاني.")
  const handlePreviewSeparator = async () => {
    if (previewAudioRef.current) previewAudioRef.current.pause();
    if (hadithAudioRef.current) hadithAudioRef.current.pause();
    setIsPlaying(false);
    setIsPreviewingSeparator(true);

    const { spokenText } = buildHadithSeparatorText(2, hadithSeparatorStyle);
    const url = await fetchMaleTtsBlobUrl(spokenText, maleVoiceId, speechSpeed);
    setIsPreviewingSeparator(false);
    if (!url) return;

    const audio = new Audio(url);
    previewAudioRef.current = audio;
    audio.onended = () => setIsPreviewingSeparator(false);
    audio.onerror = () => setIsPreviewingSeparator(false);
    void audio.play().catch(() => setIsPreviewingSeparator(false));
  };

  const handleToggleBackground = (asset: MediaAsset) => {
    // Always show the clicked background immediately in the live preview without needing to press Play!
    setPreviewBgOverride(asset);
    if (bgLoopMode === 'single-hold') {
      setSelectedBackgrounds([asset]);
      return;
    }
    setSelectedBackgrounds((prev) => {
      const exists = prev.some((p) => p.id === asset.id);
      if (exists) {
        if (prev.length > 1) {
          const next = prev.filter((p) => p.id !== asset.id);
          setPreviewBgOverride(next[0] || null);
          return next;
        }
        return prev;
      }
      return [...prev, asset];
    });
  };

  // Ambient Sound Engine sync in Hadith Mode
  useEffect(() => {
    if (!ambientEngineRef.current) {
      ambientEngineRef.current = new AmbientSoundEngine();
    }
    if (mode === 'hadith' && isPlaying && !isMuted && ambientSound !== 'none') {
      ambientEngineRef.current.start(ambientSound, 0.16);
    } else {
      ambientEngineRef.current.stop();
    }
  }, [mode, isPlaying, isMuted, ambientSound]);

  const currentTimeMsRef = useRef(currentTimeMs);
  currentTimeMsRef.current = currentTimeMs;
  const activeQuranCycleRef = useRef(0);

  const activeQuranVerseInfo = useMemo(() => {
    if (mode !== 'quran' || verses.length === 0 || quranBaseMs <= 0) return null;
    const eff = currentTimeMs >= quranBaseMs ? currentTimeMs % quranBaseMs : currentTimeMs;
    const v = verses.find((x) => eff >= x.startMs && eff < x.endMs) || verses[0];
    return { surahNumber: v.surahNumber, surahUrl: v.surahAudioUrl || v.audioUrl };
  }, [mode, verses, quranBaseMs, currentTimeMs]);

  const activeQuranSurahKey = activeQuranVerseInfo
    ? `${activeQuranVerseInfo.surahNumber}:${activeQuranVerseInfo.surahUrl}`
    : '';

  // --- QURAN AUDIO-LOCKED CONTINUOUS GAPLESS PLAYBACK ---
  useEffect(() => {
    if (mode !== 'quran' || !isPlaying || verses.length === 0 || quranBaseMs <= 0) {
      if (mode === 'quran' && quranAudioRef.current) {
        quranAudioRef.current.pause();
      }
      return;
    }

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewingReciter(false);
    }

    if (!quranAudioRef.current) {
      quranAudioRef.current = new Audio();
      quranAudioRef.current.preload = 'auto';
    }
    const audio = quranAudioRef.current;
    audio.muted = isMuted;

    const startTimeMs = currentTimeMsRef.current;
    const effectiveMs = startTimeMs >= quranBaseMs ? startTimeMs % quranBaseMs : startTimeMs;
    const targetIdx = verses.findIndex((v) => effectiveMs >= v.startMs && effectiveMs < v.endMs);
    const safeTargetIdx = targetIdx >= 0 ? targetIdx : 0;
    const targetVerse = verses[safeTargetIdx];
    const targetSurahUrl = targetVerse.surahAudioUrl || targetVerse.audioUrl;

    // Slice the contiguous block for this surah so custom ordered playlists (even repeating the same surah!) play accurately
    let blockStart = safeTargetIdx;
    while (
      blockStart > 0 &&
      verses[blockStart - 1].surahNumber === targetVerse.surahNumber &&
      (verses[blockStart].surahStartMs ?? 0) >= (verses[blockStart - 1].surahStartMs ?? 0)
    ) {
      blockStart--;
    }
    let blockEnd = safeTargetIdx;
    while (
      blockEnd < verses.length - 1 &&
      verses[blockEnd + 1].surahNumber === targetVerse.surahNumber &&
      (verses[blockEnd + 1].surahStartMs ?? 0) >= (verses[blockEnd].surahStartMs ?? 0)
    ) {
      blockEnd++;
    }
    const surahFirst = verses[blockStart];
    const surahLast = verses[blockEnd];
    const surahStartOffsetMs = surahFirst.surahStartMs ?? 0;
    const surahEndOffsetMs =
      surahLast.surahEndMs ?? surahStartOffsetMs + (surahLast.endMs - surahFirst.startMs);
    const offsetInsideVerseMs = Math.max(0, effectiveMs - targetVerse.startMs);
    const initialSeekSec = Math.max(0, ((targetVerse.surahStartMs ?? 0) + offsetInsideVerseMs) / 1000);
    activeQuranCycleRef.current = Math.floor(startTimeMs / quranBaseMs) * quranBaseMs;

    const startOrSeek = () => {
      if (Math.abs(audio.currentTime - initialSeekSec) > 0.35) {
        try {
          audio.currentTime = initialSeekSec;
        } catch {
          // Will seek once ready
        }
      }
      void audio.play().catch(() => {});
    };

    if (quranCurrentSrcRef.current !== targetSurahUrl) {
      quranCurrentSrcRef.current = targetSurahUrl;
      audio.src = targetSurahUrl;
      audio.load();
      setIsAudioLoading(true);
      audio.onerror = () => {
        if (targetVerse.fallbackAudioUrl && quranCurrentSrcRef.current !== targetVerse.fallbackAudioUrl) {
          const fallbackProxied = `/api/proxy/audio?url=${encodeURIComponent(targetVerse.fallbackAudioUrl)}`;
          quranCurrentSrcRef.current = fallbackProxied;
          audio.src = fallbackProxied;
          audio.load();
          void audio.play().catch(() => {});
        } else {
          setIsAudioLoading(false);
        }
      };
      const onCanPlay = () => {
        setIsAudioLoading(false);
        audio.removeEventListener('canplay', onCanPlay);
        if (isPlayingRef.current) startOrSeek();
      };
      audio.addEventListener('canplay', onCanPlay);
    } else {
      setIsAudioLoading(false);
      startOrSeek();
    }

    let rafId = 0;

    const tick = () => {
      if (!isPlayingRef.current) return;
      if (!audio.paused && Number.isFinite(audio.currentTime)) {
        const audioMs = audio.currentTime * 1000;
        const timelinePosInSurah = Math.max(0, audioMs - surahStartOffsetMs);
        const mappedMs = activeQuranCycleRef.current + surahFirst.startMs + timelinePosInSurah;

        if (audioMs >= surahEndOffsetMs - 80 || audio.ended) {
          const nextTimelineMs = activeQuranCycleRef.current + surahLast.endMs;
          if (nextTimelineMs >= totalDurationMs) {
            audio.pause();
            setCurrentTimeMs(totalDurationMs);
            setIsPlaying(false);
            return;
          }
          // Loop same surah smoothly or advance to next surah
          if (nextTimelineMs % quranBaseMs < 50 && surahFirst.surahNumber === surahLast.surahNumber && verses[0].surahNumber === surahFirst.surahNumber) {
            activeQuranCycleRef.current = Math.floor(nextTimelineMs / quranBaseMs) * quranBaseMs;
            audio.currentTime = surahStartOffsetMs / 1000;
            void audio.play().catch(() => {});
            setCurrentTimeMs(activeQuranCycleRef.current);
          } else {
            setCurrentTimeMs(nextTimelineMs + 10);
            return;
          }
        } else {
          setCurrentTimeMs(Math.min(totalDurationMs, mappedMs));
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
    };
  }, [mode, isPlaying, isMuted, verses, quranBaseMs, totalDurationMs, activeQuranSurahKey]);

  // --- HADITH CONTINUOUS SEAMLESS FULL-HADITH AUDIO PLAYBACK ---
  const getHadithSpokenGroup = useCallback(
    (slideIdx: number) => {
      const slides = hadithTimeline.slides;
      const slide = slides[slideIdx];
      if (!slide) return null;

      if (slide.kind === 'separator') {
        return {
          blockStart: slideIdx,
          blockEnd: slideIdx,
          blockStartMs: slide.startMs,
          blockEndMs: slide.endMs,
          speechText: slide.spokenText || slide.text,
        };
      }

      let blockStart = slideIdx;
      while (
        blockStart > 0 &&
        slides[blockStart - 1].kind !== 'separator' &&
        slides[blockStart - 1].hadithId === slide.hadithId
      ) {
        blockStart--;
      }
      let blockEnd = slideIdx;
      while (
        blockEnd < slides.length - 1 &&
        slides[blockEnd + 1].kind !== 'separator' &&
        slides[blockEnd + 1].hadithId === slide.hadithId
      ) {
        blockEnd++;
      }

      const fullItem = hadithQueue.find((h) => h.id === slide.hadithId);
      const rawFull =
        fullItem?.text ||
        slides
          .slice(blockStart, blockEnd + 1)
          .map((s) => s.spokenText || s.text)
          .join(' ');
      const cleanedFull = cleanArabicHadithForSpeech(rawFull);

      if (cleanedFull && cleanedFull.length <= 3200) {
        return {
          blockStart,
          blockEnd,
          blockStartMs: slides[blockStart].startMs,
          blockEndMs: slides[blockEnd].endMs,
          speechText: cleanedFull,
        };
      }

      return {
        blockStart: slideIdx,
        blockEnd: slideIdx,
        blockStartMs: slide.startMs,
        blockEndMs: slide.endMs,
        speechText: slide.spokenText || slide.text,
      };
    },
    [hadithTimeline.slides, hadithQueue]
  );

  const playHadithSlideAtIndex = useCallback(
    async (slideIdx: number, seekMs?: number) => {
      const slides = hadithTimeline.slides;
      if (slideIdx < 0 || slideIdx >= slides.length) {
        setIsPlaying(false);
        return;
      }

      const token = ++hadithPlaybackTokenRef.current;
      const group = getHadithSpokenGroup(slideIdx);
      if (!group) {
        setIsPlaying(false);
        return;
      }

      const blockTotalMs = Math.max(800, group.blockEndMs - group.blockStartMs);
      const startTargetMs =
        seekMs !== undefined
          ? Math.max(group.blockStartMs, Math.min(group.blockEndMs - 200, seekMs))
          : slides[slideIdx].startMs;
      const initialRatio = Math.max(
        0,
        Math.min(0.95, (startTargetMs - group.blockStartMs) / blockTotalMs)
      );
      setCurrentTimeMs(startTargetMs);

      // Lookahead preload: preload next separator AND next full hadith seamlessly in parallel
      const afterIdx1 = group.blockEnd + 1;
      if (afterIdx1 < slides.length) {
        const nextGroup1 = getHadithSpokenGroup(afterIdx1);
        if (nextGroup1) {
          void fetchMaleTtsBlobUrl(nextGroup1.speechText, maleVoiceId, speechSpeed);
          const afterIdx2 = nextGroup1.blockEnd + 1;
          if (afterIdx2 < slides.length) {
            const nextGroup2 = getHadithSpokenGroup(afterIdx2);
            if (nextGroup2) {
              void fetchMaleTtsBlobUrl(nextGroup2.speechText, maleVoiceId, speechSpeed);
            }
          }
        }
      }

      if (isMuted) {
        return;
      }

      setIsAudioLoading(true);
      const mp3Url = await fetchMaleTtsBlobUrl(group.speechText, maleVoiceId, speechSpeed);
      if (!isPlayingRef.current || hadithPlaybackTokenRef.current !== token) {
        setIsAudioLoading(false);
        return;
      }

      setIsAudioLoading(false);
      if (!mp3Url) {
        return;
      }

      if (hadithAudioRef.current) {
        hadithAudioRef.current.pause();
      }
      const audio = new Audio(mp3Url);
      audio.muted = isMuted;
      hadithAudioRef.current = audio;

      if (initialRatio > 0.02) {
        audio.addEventListener(
          'loadedmetadata',
          () => {
            if (
              hadithPlaybackTokenRef.current === token &&
              Number.isFinite(audio.duration) &&
              audio.duration > 0
            ) {
              try {
                audio.currentTime = initialRatio * audio.duration;
              } catch {
                // Ignore seek error
              }
            }
          },
          { once: true }
        );
      }

      audio.ontimeupdate = () => {
        if (!isPlayingRef.current || hadithPlaybackTokenRef.current !== token) return;
        const dur =
          Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration * 1000 : blockTotalMs;
        const ratio = Math.min(1, (audio.currentTime * 1000) / Math.max(500, dur));
        setCurrentTimeMs(group.blockStartMs + ratio * blockTotalMs);
      };

      audio.onended = () => {
        if (!isPlayingRef.current || hadithPlaybackTokenRef.current !== token) return;
        const nextIdx = group.blockEnd + 1;
        if (nextIdx < slides.length) {
          void playHadithSlideAtIndex(nextIdx);
        } else {
          setCurrentTimeMs(hadithTimeline.totalDurationMs);
          setIsPlaying(false);
        }
      };

      void audio.play().catch(() => {});
    },
    [
      hadithTimeline.slides,
      hadithTimeline.totalDurationMs,
      getHadithSpokenGroup,
      maleVoiceId,
      speechSpeed,
      isMuted,
      fetchMaleTtsBlobUrl,
    ]
  );

  useEffect(() => {
    if (mode !== 'hadith') return;
    if (!isPlaying) {
      hadithPlaybackTokenRef.current += 1;
      if (hadithAudioRef.current) hadithAudioRef.current.pause();
      setIsAudioLoading(false);
      return;
    }

    if (previewAudioRef.current) {
      previewAudioRef.current.pause();
      setIsPreviewingVoice(false);
    }

    const activeIdx = findActiveSlideAtTime(hadithTimeline.slides, currentTimeMsRef.current).index;
    if (activeIdx >= 0) {
      void playHadithSlideAtIndex(activeIdx, currentTimeMsRef.current);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, isPlaying]);

  // Mute toggling updates live audio elements cleanly
  useEffect(() => {
    if (quranAudioRef.current) quranAudioRef.current.muted = isMuted;
    if (hadithAudioRef.current) hadithAudioRef.current.muted = isMuted;
  }, [isMuted]);

  const handleTogglePlay = () => {
    if (mode === 'hadith' && hadithTimeline.slides.length === 0) return;
    if (mode === 'quran' && verses.length === 0) return;
    if (!isPlaying && currentTimeMs >= totalDurationMs - 200) {
      setCurrentTimeMs(0);
    }
    if (!isPlaying) {
      setPreviewBgOverride(null);
    }
    setIsPlaying((p) => !p);
  };

  const handleSeek = (ms: number) => {
    const clamped = Math.max(0, Math.min(totalDurationMs, ms));
    setCurrentTimeMs(clamped);
    if (mode === 'quran' && quranAudioRef.current && verses.length > 0 && quranBaseMs > 0) {
      const eff = clamped >= quranBaseMs ? clamped % quranBaseMs : clamped;
      const v = verses.find((x) => eff >= x.startMs && eff < x.endMs) || verses[0];
      const offsetInVerse = Math.max(0, eff - v.startMs);
      const sec = ((v.surahStartMs ?? 0) + offsetInVerse) / 1000;
      if (quranCurrentSrcRef.current === (v.surahAudioUrl || v.audioUrl)) {
        try {
          quranAudioRef.current.currentTime = sec;
        } catch {
          // Ignore seek before load
        }
      }
    } else if (mode === 'hadith' && isPlaying) {
      const idx = findActiveSlideAtTime(hadithTimeline.slides, clamped).index;
      if (idx >= 0) void playHadithSlideAtIndex(idx, clamped);
    }
  };

  const handleStartExport = async () => {
    if (!canOpenExport) return;
    stopAllAudio();
    hadithPlaybackTokenRef.current += 1;
    setIsPlaying(false);

    const emptySelectionError =
      mode === 'hadith' && hadithTimeline.slides.length === 0
        ? ui.isArabic
          ? 'أضف حديثاً واحداً على الأقل قبل التصدير.'
          : 'Add at least one hadith before exporting.'
        : mode === 'quran' && verses.length === 0
        ? ui.isArabic
          ? 'اختر آية واحدة على الأقل قبل التصدير.'
          : 'Select at least one verse before exporting.'
        : null;
    if (emptySelectionError) {
      setExportState({
        status: 'error',
        percent: 0,
        currentChunk: 0,
        totalChunks: 1,
        etaSeconds: null,
        message: '',
        error: emptySelectionError,
      });
      return;
    }
    if (exportAbortRef.current) {
      exportAbortRef.current.abort();
    }
    const controller = new AbortController();
    exportAbortRef.current = controller;

    if (nativeUsable || cloudUsable) {
      const nativeRequest: NativeQuranExportRequest = {
        quality: exportQuality,
        layout: effectiveExportLayout,
        style: effectiveExportStyle,
        reciterId,
        reciterName: activeReciterDisplayName,
        selection: {
          mode: selectionMode,
          surahStart,
          surahEnd,
          fromAyah,
          toAyah,
          queue: quranQueue.map((item) => ({
            surahNumber: item.surahNumber,
            fromAyah: item.fromAyah,
            toAyah: item.toAyah,
          })),
          repeatMode: quranRepeatMode,
          repeatCount,
          targetMinutes,
        },
        backgrounds: selectedBackgrounds,
        bgLoopMode,
      };
      if (cloudUsable) {
        // Serverless host: hand the long render off to a background GitHub Actions runner.
        await runRemoteQuranExport({
          request: nativeRequest,
          expectedFileCount: expectedExportFiles,
          isArabicUi: ui.isArabic,
          abortSignal: controller.signal,
          onProgress: setExportState,
        });
        return;
      }
      await runNativeQuranExport({
        request: nativeRequest,
        expectedFileCount: expectedExportFiles,
        isArabicUi: ui.isArabic,
        abortSignal: controller.signal,
        onProgress: setExportState,
      });
      return;
    }

    const voiceMeta =
      MALE_ARABIC_VOICES.find((v) => v.id === maleVoiceId) || MALE_ARABIC_VOICES[0];

    await runChunkedVideoExport({
      mode,
      verses,
      hadithSlides: hadithTimeline.slides,
      totalDurationMs: Math.max(1000, totalDurationMs),
      style: effectiveExportStyle,
      quality: exportQuality,
      backgrounds: selectedBackgrounds,
      bgLoopMode,
      reciterName: activeReciterDisplayName,
      maleVoiceEdgeId: voiceMeta.edgeVoice,
      maleVoiceStylePrompt: voiceMeta.stylePrompt,
      speechSpeed,
      isArabicUi: ui.isArabic,
      layout: effectiveExportLayout,
      onProgress: setExportState,
      abortSignal: controller.signal,
    });
  };

  const handleCancelExport = () => {
    exportAbortRef.current?.abort();
    setExportState((prev) => ({
      ...prev,
      status: 'cancelled',
      message: ui.exportCancelledMsg,
    }));
  };

  const isExporting =
    exportState.status === 'preparing' ||
    exportState.status === 'rendering' ||
    exportState.status === 'muxing';

  const activeReciterDisplayName =
    mode === 'quran'
      ? RECITERS.find((r) => r.id === reciterId)?.name || ''
      : MALE_ARABIC_VOICES.find((v) => v.id === maleVoiceId)?.name.split(' (')[0] || '';

  const handleAuthDone = (authMode: AuthMode, username: string) => {
    setAuth({ mode: authMode, username });
  };

  const handleLogout = () => {
    logout();
    setAuth(null);
  };

  if (!auth) {
    return <WelcomeAuth ui={ui} onDone={handleAuthDone} />;
  }

  return (
    <div dir={langMeta.dir} className="min-h-screen overflow-x-hidden bg-[#08110D] text-[#F4F1EA]">
      <TopBar
        mode={mode}
        onModeChange={handleModeChange}
        uiLang={uiLang}
        onUiLangChange={handleUiLangChange}
        ui={ui}
        onOpenExport={() => setIsExportOpen(true)}
        onOpenSavedVideos={() => setIsSavedDrawerOpen(true)}
        isExporting={isExporting}
        accountName={auth.mode === 'account' ? auth.username : null}
        onLogout={handleLogout}
      />

      <main className="mx-auto max-w-[1720px] px-4 pt-5 pb-28 md:px-6 lg:pb-5">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[420px_1fr] xl:grid-cols-[450px_1fr]">
          {mode === 'quran' ? (
            <QuranStudioControls
              selectedSurahStart={surahStart}
              selectedSurahEnd={surahEnd}
              selectionMode={selectionMode}
              quranQueue={quranQueue}
              onAddQueueItem={handleAddQueueItem}
              onRemoveQueueItem={handleRemoveQueueItem}
              onMoveQueueItem={handleMoveQueueItem}
              fromAyah={fromAyah}
              toAyah={toAyah}
              reciterId={reciterId}
              repeatMode={quranRepeatMode}
              onRepeatModeChange={setQuranRepeatMode}
              repeatCount={repeatCount}
              onRepeatCountChange={setRepeatCount}
              targetMinutes={targetMinutes}
              onTargetMinutesChange={setTargetMinutes}
              isLoadingVerses={isLoadingVerses}
              verseCount={verses.length}
              baseDurationMs={quranBaseMs}
              totalDurationMs={totalDurationMs}
              onSelectionModeChange={(m) => {
                setSelectionMode(m);
                if (m === 'single') {
                  handleSurahRangeChange(surahStart, surahStart);
                }
              }}
              onSurahRangeChange={handleSurahRangeChange}
              onAyahRangeChange={handleAyahRangeChange}
              onFullSurahClick={handleFullSurahClick}
              onReciterChange={setReciterId}
              onPreviewReciter={handlePreviewReciter}
              isPreviewingReciter={isPreviewingReciter}
              style={style}
              onStyleChange={updateStyle}
              mediaAssets={mediaAssets}
              selectedBackgrounds={selectedBackgrounds}
              onToggleBackground={handleToggleBackground}
              onSearchMedia={handleSearchMedia}
              onAddRandomVideos={(c) => void handleAddRandomVideos(c)}
              onSelectAllVisible={handleSelectAllVisible}
              totalMediaHits={mediaTotalHits}
              poolTotalMedia={mediaPoolTotal}
              isSearchingMedia={isSearchingMedia}
              bgLoopMode={bgLoopMode}
              onBgLoopModeChange={setBgLoopMode}
              ui={ui}
              onOpenExport={openExportSafely}
              doneSteps={quranStepsDone}
              onStepDone={markQuranStep}
              nativeExport={nativeExportReady}
            />
          ) : (
            <HadithStudioControls
              selectedBook={selectedBook}
              searchQuery={hadithSearchQuery}
              hadithResults={hadithResults}
              hadithTotalResults={hadithTotalResults}
              hadithLibraryTotal={hadithLibraryTotal}
              hadithPage={hadithPage}
              hadithTotalPages={hadithTotalPages}
              isSearchingHadith={isSearchingHadith}
              selectedQueue={hadithQueue}
              totalDurationMs={totalDurationMs}
              onBookChange={setSelectedBook}
              onSearchChange={setHadithSearchQuery}
              onTriggerSearch={(book, q, page, random) => void handleSearchHadith(book, q, page, random)}
              onAddHadith={(item) => setHadithQueue((prev) => [...prev, item])}
              onRemoveHadith={(id) =>
                setHadithQueue((prev) => {
                  const idx = prev.findIndex((x) => x.id === id);
                  if (idx === -1) return prev;
                  const next = [...prev];
                  next.splice(idx, 1);
                  return next;
                })
              }
              onClearQueue={() => {
                stopAllAudio();
                setIsPlaying(false);
                setCurrentTimeMs(0);
                setHadithQueue([]);
              }}
              separatorEnabled={hadithSeparatorEnabled}
              onSeparatorEnabledChange={setHadithSeparatorEnabled}
              separatorStyle={hadithSeparatorStyle}
              onSeparatorStyleChange={setHadithSeparatorStyle}
              includeFirstSeparator={hadithIncludeFirstSeparator}
              onIncludeFirstSeparatorChange={setHadithIncludeFirstSeparator}
              onPreviewSeparator={() => void handlePreviewSeparator()}
              isPreviewingSeparator={isPreviewingSeparator}
              maleVoiceId={maleVoiceId}
              onMaleVoiceChange={setMaleVoiceId}
              onPreviewMaleVoice={() => void handlePreviewMaleVoice()}
              isPreviewingVoice={isPreviewingVoice}
              isLoadingVoicePreview={isLoadingVoicePreview}
              speechSpeed={speechSpeed}
              onSpeechSpeedChange={setSpeechSpeed}
              ambientSound={ambientSound}
              onAmbientSoundChange={setAmbientSound}
              style={style}
              onStyleChange={updateStyle}
              mediaAssets={mediaAssets}
              selectedBackgrounds={selectedBackgrounds}
              onToggleBackground={handleToggleBackground}
              onSearchMedia={handleSearchMedia}
              onAddRandomVideos={(c) => void handleAddRandomVideos(c)}
              onSelectAllVisible={handleSelectAllVisible}
              totalMediaHits={mediaTotalHits}
              poolTotalMedia={mediaPoolTotal}
              isSearchingMedia={isSearchingMedia}
              bgLoopMode={bgLoopMode}
              onBgLoopModeChange={setBgLoopMode}
              ui={ui}
              onOpenExport={openExportSafely}
              doneSteps={hadithStepsDone}
              onStepDone={markHadithStep}
            />
          )}

          <LivePreviewCanvas
            mode={mode}
            verses={verses}
            hadithSlides={hadithTimeline.slides}
            totalDurationMs={totalDurationMs}
            currentTimeMs={currentTimeMs}
            isPlaying={isPlaying}
            isAudioLoading={isAudioLoading}
            isMuted={isMuted}
            onTogglePlay={handleTogglePlay}
            onSeek={handleSeek}
            onToggleMute={() => setIsMuted((m) => !m)}
            style={style}
            backgrounds={selectedBackgrounds}
            previewBgOverride={previewBgOverride}
            bgLoopMode={bgLoopMode}
            reciterName={activeReciterDisplayName}
            ui={ui}
            onOpenExport={openExportSafely}
          />
        </div>
      </main>

      <ExportModal
        isOpen={isExportOpen}
        state={exportState}
        quality={exportQuality}
        onQualityChange={setExportQuality}
        layout={effectiveExportLayout}
        onLayoutChange={setExportLayout}
        onStartExport={handleStartExport}
        onCancelExport={handleCancelExport}
        ui={ui}
        planPreview={exportPlanPreview}
        nativeEngine={nativeUsable}
        cloudEngine={cloudUsable}
        canStartExport={canOpenExport}
        aspectRatio={style.aspectRatio}
        onAspectRatioChange={(aspectRatio) => updateStyle({ aspectRatio })}
        onClose={() => {
          if (!isExporting) {
            setIsExportOpen(false);
            if (
              exportState.status === 'completed' &&
              exportState.downloadUrl &&
              !(exportState.totalParts && exportState.totalParts > 1)
            ) {
              const title =
                mode === 'quran'
                  ? `سورة ${SURAHS_CATALOG.find((s) => s.number === surahStart)?.name || 'القرآن'}`
                  : `حديث: ${hadithQueue[0]?.title || 'السلسلة'}`;
              const details =
                mode === 'quran' ? `${verses.length} ${ui.verseWord}` : `${hadithQueue.length} ${ui.hadithWord}`;
              const updated = saveVideoRecord(
                {
                  title,
                  mode,
                  durationMs: totalDurationMs,
                  blobUrl: exportState.downloadUrl,
                  aspectRatio: style.aspectRatio,
                  details,
                },
                libraryScope
              );
              setSavedVideos(updated);
            }
            if (exportState.status === 'completed' || exportState.status === 'error') {
              setExportState((s) => ({ ...s, status: 'idle' }));
            }
          }
        }}
      />

      <SavedVideosDrawer
        isOpen={isSavedDrawerOpen}
        savedVideos={savedVideos}
        onDelete={(id) => setSavedVideos(deleteSavedVideoRecord(id, libraryScope))}
        onClose={() => setIsSavedDrawerOpen(false)}
        ui={ui}
      />
      <footer className="mt-8 border-t border-[#1D3028] px-4 pt-4 pb-24 text-center lg:pb-4">
        <div className="mx-auto inline-flex items-center gap-2 rounded-xl border border-[#D4AF37]/25 bg-[#0F1B16] px-3 py-1.5">
          <span className="text-[10px] font-semibold tracking-wide text-[#9BA8A1]">
            تم الإنشاء بواسطة
          </span>
          <strong
            style={{ fontFamily: "'Amiri', 'Aref Ruqaa', 'Cairo', serif" }}
            className="text-base font-bold leading-tight text-[#E7C873] sm:text-lg"
          >
            جارالله عمر اليوسفي
          </strong>
        </div>
      </footer>
    </div>
  );
}
