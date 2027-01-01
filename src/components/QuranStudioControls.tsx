import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  Maximize2,
  Monitor,
  Play,
  Plus,
  Repeat,
  Search,
  Smartphone,
  Square,
  Trash2,
  Volume2,
} from 'lucide-react';
import { RECITERS, SURAHS_CATALOG } from '../data/quranCatalog';
import type {
  AspectRatio,
  BgLoopMode,
  MediaAsset,
  QuranQueueItem,
  QuranRepeatMode,
  QuranSelectionMode,
  VideoStyleSettings,
} from '../types/studio';
import type { UiStrings } from '../utils/i18n';
import { formatTimecode } from '../utils/timeline';
import { BackgroundPickerPanel } from './BackgroundPickerPanel';
import { TypographyStylePanel } from './TypographyStylePanel';
import { StudioOverlaysPanel } from './StudioOverlaysPanel';

interface QuranStudioControlsProps {
  selectedSurahStart: number;
  selectedSurahEnd: number;
  selectionMode: QuranSelectionMode;
  quranQueue: QuranQueueItem[];
  onAddQueueItem: (surahNumber: number, fromAyah: number, toAyah: number) => void;
  onRemoveQueueItem: (id: string) => void;
  onMoveQueueItem: (id: string, direction: 'up' | 'down') => void;
  fromAyah: number;
  toAyah: number;
  reciterId: string;
  repeatMode: QuranRepeatMode;
  onRepeatModeChange: (mode: QuranRepeatMode) => void;
  repeatCount: number;
  onRepeatCountChange: (count: number) => void;
  targetMinutes: number;
  onTargetMinutesChange: (minutes: number) => void;
  isLoadingVerses: boolean;
  verseCount: number;
  baseDurationMs: number;
  totalDurationMs: number;
  onSelectionModeChange: (mode: QuranSelectionMode) => void;
  onSurahRangeChange: (startSurah: number, endSurah: number) => void;
  onAyahRangeChange: (from: number, to: number) => void;
  onFullSurahClick: () => void;
  onReciterChange: (reciterId: string) => void;
  onPreviewReciter: (reciterId: string) => void;
  isPreviewingReciter: boolean;
  style: VideoStyleSettings;
  onStyleChange: (patch: Partial<VideoStyleSettings>) => void;
  mediaAssets: MediaAsset[];
  selectedBackgrounds: MediaAsset[];
  onToggleBackground: (asset: MediaAsset) => void;
  onSearchMedia: (q: string, category: string, typeFilter?: 'all' | 'video' | 'image') => void;
  onAddRandomVideos: (count: number) => void;
  onSelectAllVisible: () => void;
  totalMediaHits: number;
  poolTotalMedia: number;
  isSearchingMedia: boolean;
  bgLoopMode: BgLoopMode;
  onBgLoopModeChange: (mode: BgLoopMode) => void;
  ui: UiStrings;
  onOpenExport: () => void;
  doneSteps: number[];
  onStepDone: (step: number) => void;
  nativeExport: boolean;
}

const REPEAT_COUNT_PRESETS = [1, 2, 3, 5, 7, 10, 20, 50];

export const ASPECT_RATIO_OPTIONS: Array<{
  ratio: AspectRatio;
  titleAr: string;
  titleIntl: string;
  dims: string;
  hint: string;
  icon: React.ReactNode;
}> = [
  {
    ratio: '9:16',
    titleAr: 'طولي (9:16)',
    titleIntl: 'Portrait (9:16)',
    dims: '1080×1920',
    hint: 'TikTok · Reels · Shorts',
    icon: <Smartphone className="h-4 w-4" aria-hidden="true" />,
  },
  {
    ratio: '16:9',
    titleAr: 'عرضي (16:9)',
    titleIntl: 'Widescreen (16:9)',
    dims: '1920×1080',
    hint: 'YouTube · TV',
    icon: <Monitor className="h-4 w-4" aria-hidden="true" />,
  },
  {
    ratio: '1:1',
    titleAr: 'مربع (1:1)',
    titleIntl: 'Square (1:1)',
    dims: '1080×1080',
    hint: 'Social Posts',
    icon: <Square className="h-4 w-4" aria-hidden="true" />,
  },
  {
    ratio: '4:5',
    titleAr: 'إنستغرام (4:5)',
    titleIntl: 'Instagram (4:5)',
    dims: '1080×1350',
    hint: 'Instagram Feed · Facebook',
    icon: <Smartphone className="h-4 w-4" aria-hidden="true" />,
  },
  {
    ratio: '3:4',
    titleAr: 'بطاقة طولية (3:4)',
    titleIntl: 'Vertical Card (3:4)',
    dims: '1080×1440',
    hint: 'X · WhatsApp · Feed',
    icon: <Smartphone className="h-4 w-4" aria-hidden="true" />,
  },
  {
    ratio: '4:3',
    titleAr: 'كلاسيكي عرضي (4:3)',
    titleIntl: 'Classic (4:3)',
    dims: '1440×1080',
    hint: 'Classic Screens',
    icon: <Monitor className="h-4 w-4" aria-hidden="true" />,
  },
  {
    ratio: '21:9',
    titleAr: 'سينمائي عريض (21:9)',
    titleIntl: 'Cinema (21:9)',
    dims: '2560×1080',
    hint: 'YouTube Cinema',
    icon: <Maximize2 className="h-4 w-4" aria-hidden="true" />,
  },
  {
    ratio: '2:3',
    titleAr: 'بوستر (2:3)',
    titleIntl: 'Poster (2:3)',
    dims: '1080×1620',
    hint: 'Pinterest · Vertical',
    icon: <Smartphone className="h-4 w-4" aria-hidden="true" />,
  },
];

export const QuranStudioControls: React.FC<QuranStudioControlsProps> = ({
  selectedSurahStart,
  selectedSurahEnd,
  selectionMode,
  quranQueue,
  onAddQueueItem,
  onRemoveQueueItem,
  onMoveQueueItem,
  fromAyah,
  toAyah,
  reciterId,
  repeatMode,
  onRepeatModeChange,
  repeatCount,
  onRepeatCountChange,
  targetMinutes,
  onTargetMinutesChange,
  isLoadingVerses,
  verseCount,
  baseDurationMs,
  totalDurationMs,
  onSelectionModeChange,
  onSurahRangeChange,
  onAyahRangeChange,
  onFullSurahClick,
  onReciterChange,
  onPreviewReciter,
  isPreviewingReciter,
  style,
  onStyleChange,
  mediaAssets,
  selectedBackgrounds,
  onToggleBackground,
  onSearchMedia,
  onAddRandomVideos,
  onSelectAllVisible,
  totalMediaHits,
  poolTotalMedia,
  isSearchingMedia,
  bgLoopMode,
  onBgLoopModeChange,
  ui,
  onOpenExport,
  doneSteps,
  onStepDone,
  nativeExport,
}) => {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [surahQuery, setSurahQuery] = useState('');

  const STEPS = [
    { num: 1, title: ui.step1Quran },
    { num: 2, title: ui.step2Bg },
    { num: 3, title: ui.step3Text },
    { num: 4, title: 'الإضافات' },
    { num: 5, title: ui.step4Size },
  ];

  const doneSet = useMemo(() => new Set(doneSteps), [doneSteps]);
  const allStepsDone = [1, 2, 3, 4].every((s) => doneSet.has(s));
  const missingSteps = [1, 2, 3, 4].filter((s) => !doneSet.has(s));
  const canFinish = !isLoadingVerses && verseCount > 0;
  const exportUnlocked = allStepsDone && canFinish;

  // Complete the final checklist item when moving from overlays to export settings.
  useEffect(() => {
    if (activeStep === 5 && !doneSet.has(4) && [1, 2, 3].every((s) => doneSet.has(s))) {
      onStepDone(4);
    }
  }, [activeStep, doneSet, onStepDone]);

  const goNextStep = () => {
    if (activeStep <= 3) {
      onStepDone(activeStep);
      if (activeStep === 3) {
        const covered = [1, 2, 3].every((s) => s === activeStep || doneSet.has(s));
        if (covered) onStepDone(3);
      }
    }
    setActiveStep(Math.min(5, activeStep + 1));
  };

  const handleOpenExport = () => {
    if (!exportUnlocked) return;
    onOpenExport();
  };

  const durationPresets = [
    { minutes: 0, label: ui.originalLabel },
    { minutes: 5, label: `5 ${ui.minutesShort}` },
    { minutes: 15, label: `15 ${ui.minutesShort}` },
    { minutes: 30, label: `30 ${ui.minutesShort}` },
    { minutes: 60, label: `1 ${ui.hourSingle}` },
    { minutes: 180, label: `3 ${ui.hoursPlural}` },
    { minutes: 360, label: `6 ${ui.hoursPlural}` },
    { minutes: 600, label: `10 ${ui.hoursPlural}` },
    { minutes: 1200, label: `20 ${ui.hoursPlural}` },
  ];

  const currentSurahMeta = useMemo(
    () => SURAHS_CATALOG.find((s) => s.number === selectedSurahStart) || SURAHS_CATALOG[0],
    [selectedSurahStart]
  );

  const filteredSurahs = useMemo(() => {
    const q = surahQuery.trim();
    if (!q) return SURAHS_CATALOG;
    return SURAHS_CATALOG.filter(
      (s) =>
        s.name.includes(q) ||
        s.englishName.toLowerCase().includes(q.toLowerCase()) ||
        String(s.number) === q
    );
  }, [surahQuery]);

  const formatRepeatPreset = (cnt: number) => {
    if (cnt === 1) return ui.once;
    if (cnt === 2) return ui.twice;
    if (ui.isArabic) return cnt <= 10 ? `${cnt} ${ui.times}` : `${cnt} ${ui.timeSingle}`;
    return `${cnt} ${ui.times}`;
  };

  return (
    <aside
      aria-label={ui.quranStudio}
      className="order-2 flex min-w-0 flex-col rounded-2xl border border-[#1D3028] bg-[#0F1B16] shadow-md lg:sticky lg:top-[87px] lg:order-1 lg:max-h-[calc(100vh-103px)]"
    >
      {/* Numbered Stepper Tabs */}
      <div className="grid grid-cols-2 gap-1 rounded-t-2xl border-b border-[#1D3028] bg-[#0B1511] p-1.5 sm:grid-cols-5">
        {STEPS.map((st) => {
          const active = activeStep === st.num;
          const done = doneSet.has(st.num) && !active;
          return (
            <button
              key={st.num}
              type="button"
              onClick={() => setActiveStep(st.num)}
              aria-current={active ? 'step' : undefined}
              title={done ? `${ui.exportStepDone} — ${st.title}` : st.title}
              className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl px-1.5 py-1.5 text-center transition-all ${
                active
                  ? 'bg-[#17785D] text-white shadow-xs'
                  : done
                  ? 'bg-[#10251D] text-[#BFE6D6] hover:bg-[#13221C]'
                  : 'text-[#9BA8A1] hover:bg-[#13221C] hover:text-[#F4F1EA]'
              }`}
            >
              <span
                className={`flex items-center gap-1 font-mono text-[11px] tabular-nums ${
                  active ? 'text-[#E7C873]' : ''
                }`}
              >
                {st.num}
                {done ? <CheckCircle2 className="h-3 w-3 text-[#66D1B0]" aria-hidden="true" /> : null}
              </span>
              <span className="mt-0.5 max-w-full text-[11px] font-bold leading-tight">
                {st.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Step Body */}
      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-5">
        {activeStep === 1 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#F4F1EA]">{ui.qStep1Title}</h3>
              <p className="mt-0.5 text-xs text-[#9BA8A1]">{ui.qStep1Sub}</p>
            </div>

            {/* Selection Scope Mode */}
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {(
                [
                  { id: 'single', label: ui.modeSingle },
                  { id: 'custom', label: ui.modeCustom },
                  { id: 'multi', label: ui.modeMulti },
                  { id: 'full-mushaf', label: ui.modeFullMushaf },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectionModeChange(m.id)}
                  className={`min-h-[38px] truncate rounded-xl border px-1.5 py-1.5 text-[11px] font-bold transition-colors ${
                    selectionMode === m.id
                      ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                      : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:text-[#F4F1EA]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {/* Smart Surah Search + Dropdown */}
            {selectionMode !== 'full-mushaf' && (
              <div className="space-y-2.5">
                <div className="relative">
                  <label htmlFor="surah-search" className="sr-only">
                    {ui.searchBtn}
                  </label>
                  <input
                    id="surah-search"
                    type="text"
                    value={surahQuery}
                    onChange={(e) => setSurahQuery(e.target.value)}
                    placeholder={ui.searchSurahPlaceholder}
                    className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] ps-9 pe-3 text-xs text-[#F4F1EA] placeholder:text-[#6E7F77] focus:border-[#1E8A6B] focus:outline-none"
                  />
                  <Search
                    className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-[#9BA8A1]"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="surah-start-select" className="block text-xs font-semibold text-[#F4F1EA]">
                    {selectionMode === 'multi' ? ui.fromSurah : ui.selectSurah}
                  </label>
                  <select
                    id="surah-start-select"
                    value={selectedSurahStart}
                    onChange={(e) => {
                      const num = Number(e.target.value);
                      onSurahRangeChange(num, selectionMode === 'multi' ? Math.max(num, selectedSurahEnd) : num);
                    }}
                    className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 text-sm text-[#F4F1EA] focus:border-[#1E8A6B] focus:outline-none [&>option]:bg-[#0F1B16] [&>option]:text-[#F4F1EA]"
                  >
                    {filteredSurahs.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {ui.isArabic ? s.name : `${s.englishName} (${s.name})`} ({s.numberOfAyahs} {ui.ayahUnit})
                      </option>
                    ))}
                  </select>
                </div>

                {selectionMode === 'multi' && (
                  <div className="space-y-1.5">
                    <label htmlFor="surah-end-select" className="block text-xs font-semibold text-[#F4F1EA]">
                      {ui.toSurah}
                    </label>
                    <select
                      id="surah-end-select"
                      value={selectedSurahEnd}
                      onChange={(e) => onSurahRangeChange(selectedSurahStart, Number(e.target.value))}
                      className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 text-sm text-[#F4F1EA] focus:border-[#1E8A6B] focus:outline-none [&>option]:bg-[#0F1B16] [&>option]:text-[#F4F1EA]"
                    >
                      {SURAHS_CATALOG.filter((s) => s.number >= selectedSurahStart).map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.number}. {ui.isArabic ? s.name : `${s.englishName} (${s.name})`} ({s.numberOfAyahs} {ui.ayahUnit})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Exact Ayah Range (Single Surah & Custom Ordered Playlist) */}
            {(selectionMode === 'single' || selectionMode === 'custom') && (
              <div className="space-y-2.5 border-t border-[#1D3028] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#F4F1EA]">
                    {selectionMode === 'custom' ? ui.selectAyahThenAdd : ui.selectAyahRange}
                  </span>
                  <button
                    type="button"
                    onClick={onFullSurahClick}
                    className="min-h-[32px] rounded-lg border border-[#D4AF37]/45 bg-[#2A2411] px-2.5 text-[11px] font-bold text-[#F4E6C1] hover:bg-[#3A3217] whitespace-nowrap"
                  >
                    {ui.fullSurahBtn} ({currentSurahMeta.numberOfAyahs} {ui.ayahUnit})
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="from-ayah-input" className="mb-1 block text-[11px] font-medium text-[#9BA8A1]">
                      {ui.fromAyah}
                    </label>
                    <input
                      id="from-ayah-input"
                      type="number"
                      min={1}
                      max={currentSurahMeta.numberOfAyahs}
                      value={fromAyah}
                      onChange={(e) => onAyahRangeChange(Number(e.target.value), toAyah)}
                      className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 font-mono text-sm text-[#F4F1EA] tabular-nums focus:border-[#1E8A6B] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="to-ayah-input" className="mb-1 block text-[11px] font-medium text-[#9BA8A1]">
                      {ui.toAyah}
                    </label>
                    <input
                      id="to-ayah-input"
                      type="number"
                      min={fromAyah}
                      max={currentSurahMeta.numberOfAyahs}
                      value={toAyah}
                      onChange={(e) => onAyahRangeChange(fromAyah, Number(e.target.value))}
                      className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 font-mono text-sm text-[#F4F1EA] tabular-nums focus:border-[#1E8A6B] focus:outline-none"
                    />
                  </div>
                </div>

                {selectionMode === 'custom' && (
                  <div className="space-y-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onAddQueueItem(selectedSurahStart, fromAyah, toAyah)}
                      className="flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#17785D] px-3 text-xs font-bold text-white transition-colors hover:bg-[#1E8A6B]"
                    >
                      <Plus className="h-4 w-4" aria-hidden="true" />
                      <span>
                        {ui.addToPlaylist}: {ui.isArabic ? currentSurahMeta.name : currentSurahMeta.englishName} ({fromAyah}–{toAyah})
                      </span>
                    </button>

                    <div className="space-y-1.5 rounded-xl border border-[#1D3028] bg-[#0B1511] p-2.5">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-[#F4F1EA]">
                          {ui.playlistOrder} ({quranQueue.length})
                        </span>
                        <span className="text-[#9BA8A1]">{ui.playlistHint}</span>
                      </div>

                      {quranQueue.length === 0 ? (
                        <p className="py-2 text-center text-[11px] text-[#9BA8A1]">{ui.playlistEmpty}</p>
                      ) : (
                        <ul className="max-h-48 space-y-1.5 overflow-y-auto pe-1">
                          {quranQueue.map((item, idx) => {
                            const meta = SURAHS_CATALOG.find((s) => s.number === item.surahNumber);
                            const isFull =
                              meta && item.fromAyah === 1 && item.toAyah >= meta.numberOfAyahs;
                            return (
                              <li
                                key={item.id}
                                className="flex items-center justify-between gap-2 rounded-lg border border-[#1D3028] bg-[#13221C] px-2.5 py-1.5"
                              >
                                <div className="flex min-w-0 items-center gap-2">
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#14352B] font-mono text-[10px] font-bold text-[#66D1B0] tabular-nums">
                                    {idx + 1}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="truncate text-xs font-semibold text-[#F4F1EA]">
                                      {ui.isArabic
                                        ? meta?.name || `سورة ${item.surahNumber}`
                                        : meta?.englishName || `Surah ${item.surahNumber}`}
                                    </p>
                                    <p className="text-[10px] text-[#9BA8A1] tabular-nums">
                                      {isFull
                                        ? `${ui.fullSurahBtn} (${meta?.numberOfAyahs} ${ui.ayahUnit})`
                                        : `${item.fromAyah} – ${item.toAyah}`}
                                    </p>
                                  </div>
                                </div>

                                <div className="flex shrink-0 items-center gap-1">
                                  <button
                                    type="button"
                                    aria-label="Up"
                                    disabled={idx === 0}
                                    onClick={() => onMoveQueueItem(item.id, 'up')}
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1D3028] bg-[#0B1511] text-[#F4F1EA] hover:border-[#1E8A6B] disabled:opacity-30"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Down"
                                    disabled={idx === quranQueue.length - 1}
                                    onClick={() => onMoveQueueItem(item.id, 'down')}
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1D3028] bg-[#0B1511] text-[#F4F1EA] hover:border-[#1E8A6B] disabled:opacity-30"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Remove"
                                    disabled={quranQueue.length <= 1}
                                    onClick={() => onRemoveQueueItem(item.id)}
                                    className="flex h-7 w-7 items-center justify-center rounded-md border border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:border-red-500/50 hover:text-red-400 disabled:opacity-30"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Reciter Selector + Preview Audio (concise label so Sheikh's name NEVER clips!) */}
            <div className="space-y-2 border-t border-[#1D3028] pt-3">
              <label htmlFor="reciter-select" className="block text-xs font-semibold text-[#F4F1EA]">
                {ui.reciterLabelPrefix} ({RECITERS.length} {ui.reciterLabelSuffix})
              </label>
              <div className="flex min-w-0 flex-col gap-2 sm:flex-row">
                <select
                  id="reciter-select"
                  value={reciterId}
                  onChange={(e) => onReciterChange(e.target.value)}
                  className="h-10 min-w-0 w-full flex-1 rounded-xl border border-[#1D3028] bg-[#0B1511] px-2.5 text-xs font-semibold text-[#F4F1EA] focus:border-[#1E8A6B] focus:outline-none sm:text-sm [&>option]:bg-[#0F1B16] [&>option]:text-[#F4F1EA]"
                >
                  {RECITERS.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} — {r.style.split('—')[0].trim()}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onPreviewReciter(reciterId)}
                  className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#2A2411] px-3 text-xs font-bold text-[#F4E6C1] transition-colors hover:bg-[#3A3217] whitespace-nowrap shrink-0"
                >
                  {isPreviewingReciter ? (
                    <>
                      <Volume2 className="h-4 w-4 animate-pulse" aria-hidden="true" />
                      <span>{ui.stopPreview}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ui.previewVoice}</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Dual Repeat Mode: By Count OR By Minutes/Hours */}
            <div className="space-y-2.5 border-t border-[#1D3028] pt-3">
              <div className="space-y-0.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F1EA]">
                  <Repeat className="h-3.5 w-3.5 text-[#66D1B0]" aria-hidden="true" />
                  <span>{ui.repeatTitle}</span>
                </div>
                <p className="text-[11px] text-[#9BA8A1]">{ui.repeatDesc}</p>
              </div>

              <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-[#1D3028] bg-[#08110D] p-1">
                <button
                  type="button"
                  onClick={() => onRepeatModeChange('count')}
                  className={`flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    repeatMode === 'count'
                      ? 'bg-[#17785D] text-white'
                      : 'text-[#9BA8A1] hover:text-[#F4F1EA]'
                  }`}
                >
                  <Repeat className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{ui.repeatByCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRepeatModeChange('duration')}
                  className={`flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-bold transition-colors whitespace-nowrap ${
                    repeatMode === 'duration'
                      ? 'bg-[#17785D] text-white'
                      : 'text-[#9BA8A1] hover:text-[#F4F1EA]'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="truncate">{ui.repeatByDuration}</span>
                </button>
              </div>

              {repeatMode === 'count' ? (
                <div className="space-y-2">
                  <div className="grid grid-cols-4 gap-1.5">
                    {REPEAT_COUNT_PRESETS.map((cnt) => {
                      const active = repeatCount === cnt;
                      return (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => onRepeatCountChange(cnt)}
                          className={`min-h-[34px] rounded-lg px-2 text-[11px] font-bold transition-colors whitespace-nowrap tabular-nums ${
                            active
                              ? 'bg-[#D4AF37] text-[#0B1511]'
                              : 'border border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {formatRepeatPreset(cnt)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="custom-repeat-count"
                      className="text-[11px] font-medium text-[#9BA8A1] whitespace-nowrap"
                    >
                      {ui.customCount}
                    </label>
                    <input
                      id="custom-repeat-count"
                      type="number"
                      min={1}
                      max={200}
                      value={repeatCount}
                      onChange={(e) => {
                        const v = Math.max(1, Math.min(200, Number(e.target.value) || 1));
                        onRepeatCountChange(v);
                      }}
                      className="h-9 w-24 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2.5 font-mono text-sm text-[#F4F1EA] tabular-nums focus:border-[#1E8A6B] focus:outline-none"
                    />
                    <span className="text-[11px] text-[#9BA8A1]">{ui.timeSingle}</span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-3 gap-1.5">
                    {durationPresets.map((p) => {
                      const active = targetMinutes === p.minutes;
                      return (
                        <button
                          key={p.minutes}
                          type="button"
                          onClick={() => onTargetMinutesChange(p.minutes)}
                          className={`min-h-[34px] rounded-lg px-2 text-[11px] font-bold transition-colors whitespace-nowrap ${
                            active
                              ? 'bg-[#D4AF37] text-[#0B1511]'
                              : 'border border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:text-[#F4F1EA]'
                          }`}
                        >
                          {p.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2">
                    <label
                      htmlFor="custom-target-minutes"
                      className="text-[11px] font-medium text-[#9BA8A1] whitespace-nowrap"
                    >
                      {ui.customDurationLabel}
                    </label>
                    <input
                      id="custom-target-minutes"
                      type="number"
                      min={0}
                      max={1200}
                      value={targetMinutes}
                      onChange={(e) => {
                        const v = Math.max(0, Math.min(1200, Number(e.target.value) || 0));
                        onTargetMinutesChange(v);
                      }}
                      className="h-9 w-24 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2.5 font-mono text-sm text-[#F4F1EA] tabular-nums focus:border-[#1E8A6B] focus:outline-none"
                    />
                    <span className="text-[11px] text-[#9BA8A1]">{ui.minutesZeroOriginal}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Active Sync Summary */}
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#1E8A6B]/40 bg-[#14352B]/70 px-3 py-2.5 text-xs">
              <span className="flex min-w-0 items-center gap-2 text-[#F4F1EA]">
                {isLoadingVerses ? (
                  <Loader2 className="h-4 w-4 shrink-0 animate-spin text-[#66D1B0]" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                )}
                <span className="truncate font-medium">
                  {isLoadingVerses
                    ? ui.loadingVerses
                    : repeatMode === 'count' && repeatCount > 1
                      ? `${verseCount} ${ui.verseWord} × ${repeatCount} (${formatTimecode(baseDurationMs)})`
                      : repeatMode === 'duration' && targetMinutes > 0
                        ? `${verseCount} ${ui.verseWord} (${formatTimecode(baseDurationMs)})`
                        : `${verseCount} ${ui.versesConnectedNoGap}`}
                </span>
              </span>
              <span className="shrink-0 font-mono font-bold text-[#E7C873] tabular-nums">
                {formatTimecode(totalDurationMs)}
              </span>
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#F4F1EA]">{ui.qStep2Title}</h3>
              <p className="mt-0.5 text-xs text-[#9BA8A1]">{ui.qStep2Sub}</p>
            </div>
            {selectionMode === 'full-mushaf' ? (
              <p className="rounded-xl border border-[#1E8A6B]/40 bg-[#14352B]/60 px-3 py-2 text-[11px] leading-relaxed text-[#AEE5D2]">
                {ui.exportFullMushafBgNote}
              </p>
            ) : null}
            <BackgroundPickerPanel
              assets={mediaAssets}
              selectedAssets={selectedBackgrounds}
              onToggleAsset={onToggleBackground}
              onSearchMedia={onSearchMedia}
              onAddRandomVideos={onAddRandomVideos}
              onSelectAllVisible={onSelectAllVisible}
              totalHits={totalMediaHits}
              poolTotal={poolTotalMedia}
              isSearching={isSearchingMedia}
              loopMode={bgLoopMode}
              onLoopModeChange={onBgLoopModeChange}
              overlayDarkness={style.overlayDarkness}
              onOverlayDarknessChange={(val) => onStyleChange({ overlayDarkness: val })}
              ui={ui}
            />
          </div>
        )}

        {activeStep === 3 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#F4F1EA]">{ui.qStep3Title}</h3>
              <p className="mt-0.5 text-xs text-[#9BA8A1]">{ui.qStep3Sub}</p>
            </div>
            <TypographyStylePanel mode="quran" style={style} onChange={onStyleChange} ui={ui} />
          </div>
        )}

        {activeStep === 4 && <StudioOverlaysPanel mode="quran" style={style} onChange={onStyleChange} />}

        {activeStep === 5 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#F4F1EA]">{ui.qStep4Title}</h3>
              <p className="mt-0.5 text-xs text-[#9BA8A1]">{ui.qStep4Sub}</p>
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {ASPECT_RATIO_OPTIONS.map((opt) => {
                const active = style.aspectRatio === opt.ratio;
                return (
                  <button
                    key={opt.ratio}
                    type="button"
                    onClick={() => onStyleChange({ aspectRatio: opt.ratio })}
                    className={`flex flex-col items-start gap-1.5 rounded-xl border p-3 text-start transition-colors ${
                      active
                        ? 'border-[#1E8A6B] bg-[#14352B]'
                        : 'border-[#1D3028] bg-[#0B1511] hover:border-[#1E8A6B]/70'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          active ? 'bg-[#17785D] text-white' : 'bg-[#13221C] text-[#9BA8A1]'
                        }`}
                      >
                        {opt.icon}
                      </span>
                      <span dir="ltr" className="font-mono text-[11px] font-bold text-[#66D1B0] tabular-nums">
                        {opt.dims}
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#F4F1EA]">
                        {ui.isArabic ? opt.titleAr : opt.titleIntl}
                      </p>
                      <p className="text-[10px] text-[#9BA8A1]">{opt.hint}</p>
                    </div>
                  </button>
                );
              })}
            </div>

            {!exportUnlocked ? (
              <div className="space-y-1.5 rounded-xl border border-[#D4AF37]/40 bg-[#2A2110]/70 p-3.5">
                <p className="flex items-center gap-1.5 text-xs font-bold text-[#F0DFA8]">
                  <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {ui.exportStepsGateTitle}
                </p>
                <p className="text-[11px] leading-relaxed text-[#D9C9A0]">{ui.exportStepsGateHint}</p>
                {missingSteps.length > 0 ? (
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {missingSteps.map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setActiveStep(s)}
                        className="rounded-lg border border-[#D4AF37]/40 bg-[#0B1511] px-2 py-1 text-[11px] font-semibold text-[#F0DFA8] hover:border-[#D4AF37]"
                      >
                        {ui.stepOf} {s}: {STEPS[s - 1].title}
                      </button>
                    ))}
                  </div>
                ) : isLoadingVerses ? (
                  <p className="flex items-center gap-1.5 text-[11px] text-[#D9C9A0]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    {ui.loadingVerses}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="flex items-center gap-1.5 rounded-xl border border-[#1E8A6B]/40 bg-[#14352B]/70 px-3 py-2 text-[11px] font-semibold text-[#AEE5D2]">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                {ui.exportReadyLabel}
                {nativeExport ? ` — ${ui.exportNativeBadge}` : ''}
              </p>
            )}

            <button
              type="button"
              onClick={handleOpenExport}
              disabled={!exportUnlocked}
              className={`mt-2 min-h-[46px] w-full rounded-xl px-4 py-3 text-sm font-bold shadow-xs transition-colors ${
                exportUnlocked
                  ? 'bg-[#D4AF37] text-[#0B1511] hover:bg-[#E7C873]'
                  : 'cursor-not-allowed bg-[#3A3421] text-[#9BA8A1]'
              }`}
            >
              {ui.exportFinalMp4}
            </button>
          </div>
        )}

      </div>

      {/* Step Footer Quick Navigation: pinned to the bottom of the panel so "Next Step" is always reachable */}
      <div
        className="fixed inset-x-0 bottom-0 z-20 flex shrink-0 items-center justify-between gap-2 border-t border-[#1D3028] bg-[#0F1B16]/95 px-4 py-3 shadow-[0_-10px_30px_rgba(0,0,0,0.45)] backdrop-blur-md lg:static lg:rounded-b-2xl lg:bg-[#0F1B16] lg:shadow-none"
        style={{ paddingBottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
      >
        <button
          type="button"
          disabled={activeStep === 1}
          onClick={() => setActiveStep((s) => Math.max(1, s - 1))}
          className="min-h-[36px] rounded-xl border border-[#1D3028] px-3 text-xs font-semibold text-[#9BA8A1] hover:text-[#F4F1EA] disabled:opacity-40"
        >
          {ui.prevStep}
        </button>
        <span className="text-xs font-medium text-[#9BA8A1] tabular-nums">
          {`${ui.stepOf} ${activeStep} / 5`}
        </span>
        {activeStep < 5 ? (
          <button
            type="button"
            onClick={goNextStep}
            className="min-h-[36px] rounded-xl bg-[#17785D] px-3 text-xs font-bold text-white hover:bg-[#1E8A6B]"
          >
            {ui.nextStep}
          </button>
        ) : (
          <button
            type="button"
            onClick={handleOpenExport}
            disabled={!exportUnlocked}
            title={exportUnlocked ? ui.startExport : ui.exportStepsGateHint}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-xl px-3 text-xs font-bold ${
              exportUnlocked
                ? 'bg-[#D4AF37] text-[#0B1511] hover:bg-[#E7C873]'
                : 'cursor-not-allowed border border-[#1D3028] bg-[#0B1511] text-[#6E7F77]'
            }`}
          >
            {!exportUnlocked ? <Lock className="h-3.5 w-3.5" aria-hidden="true" /> : null}
            {ui.startExport}
          </button>
        )}
      </div>
    </aside>
  );
};
