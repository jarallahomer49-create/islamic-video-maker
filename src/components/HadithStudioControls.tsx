import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudRain,
  Loader2,
  Lock,
  Play,
  Plus,
  Search,
  Shuffle,
  Trash2,
  Volume2,
  Wind,
} from 'lucide-react';
import { HADITH_BOOKS, HADITH_TOPIC_FILTERS } from '../data/hadithCatalog';
import type {
  AmbientSoundType,
  BgLoopMode,
  HadithItem,
  HadithSeparatorStyle,
  MediaAsset,
  SpeechSpeed,
  VideoStyleSettings,
} from '../types/studio';
import type { UiStrings } from '../utils/i18n';
import { MALE_ARABIC_VOICES } from '../utils/voiceFilter';
import { formatTimecode } from '../utils/timeline';
import { BackgroundPickerPanel } from './BackgroundPickerPanel';
import { ASPECT_RATIO_OPTIONS } from './QuranStudioControls';
import { TypographyStylePanel } from './TypographyStylePanel';
import { StudioOverlaysPanel } from './StudioOverlaysPanel';

interface HadithStudioControlsProps {
  selectedBook: string;
  searchQuery: string;
  hadithResults: HadithItem[];
  hadithTotalResults: number;
  hadithLibraryTotal: number;
  hadithPage: number;
  hadithTotalPages: number;
  isSearchingHadith: boolean;
  selectedQueue: HadithItem[];
  totalDurationMs: number;
  onBookChange: (book: string) => void;
  onSearchChange: (q: string) => void;
  onTriggerSearch: (book: string, q: string, page?: number, random?: boolean) => void;
  onAddHadith: (item: HadithItem) => void;
  onRemoveHadith: (id: string) => void;
  onClearQueue: () => void;
  separatorEnabled: boolean;
  onSeparatorEnabledChange: (enabled: boolean) => void;
  separatorStyle: HadithSeparatorStyle;
  onSeparatorStyleChange: (style: HadithSeparatorStyle) => void;
  includeFirstSeparator: boolean;
  onIncludeFirstSeparatorChange: (include: boolean) => void;
  onPreviewSeparator: () => void;
  isPreviewingSeparator?: boolean;
  maleVoiceId: string;
  onMaleVoiceChange: (voiceId: string) => void;
  onPreviewMaleVoice: () => void;
  isPreviewingVoice: boolean;
  isLoadingVoicePreview?: boolean;
  speechSpeed: SpeechSpeed;
  onSpeechSpeedChange: (speed: SpeechSpeed) => void;
  ambientSound: AmbientSoundType;
  onAmbientSoundChange: (ambient: AmbientSoundType) => void;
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
}

export const HadithStudioControls: React.FC<HadithStudioControlsProps> = ({
  selectedBook,
  searchQuery,
  hadithResults,
  hadithTotalResults,
  hadithLibraryTotal,
  hadithPage,
  hadithTotalPages,
  isSearchingHadith,
  selectedQueue,
  totalDurationMs,
  onBookChange,
  onSearchChange,
  onTriggerSearch,
  onAddHadith,
  onRemoveHadith,
  onClearQueue,
  separatorEnabled,
  onSeparatorEnabledChange,
  separatorStyle,
  onSeparatorStyleChange,
  includeFirstSeparator,
  onIncludeFirstSeparatorChange,
  onPreviewSeparator,
  isPreviewingSeparator = false,
  maleVoiceId,
  onMaleVoiceChange,
  onPreviewMaleVoice,
  isPreviewingVoice,
  isLoadingVoicePreview = false,
  speechSpeed,
  onSpeechSpeedChange,
  ambientSound,
  onAmbientSoundChange,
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
}) => {
  const [activeStep, setActiveStep] = useState<number>(1);
  const [step3Tab, setStep3Tab] = useState<'bg' | 'font' | 'size'>('bg');

  const STEPS = [
    { num: 1, title: ui.step1Hadith },
    { num: 2, title: ui.step2Voice },
    { num: 3, title: ui.step3HadithStyle },
    { num: 4, title: 'الإضافات' },
  ];

  const doneSet = useMemo(() => new Set(doneSteps), [doneSteps]);
  const allStepsDone = [1, 2, 3].every((s) => doneSet.has(s));
  const missingSteps = [1, 2, 3].filter((s) => !doneSet.has(s));
  const exportUnlocked = allStepsDone && selectedQueue.length > 0;

  useEffect(() => {
    if (activeStep === 3 && !doneSet.has(3) && [1, 2].every((s) => doneSet.has(s))) {
      onStepDone(3);
    }
  }, [activeStep, doneSet, onStepDone]);

  const goNextStep = () => {
    onStepDone(activeStep);
    const next = Math.min(3, activeStep + 1);
    if (next === 3) {
      const covered = [1, 2].every((s) => s === activeStep || doneSet.has(s));
      if (covered) onStepDone(3);
    }
    setActiveStep(next);
  };

  const handleOpenExport = () => {
    if (!exportUnlocked) return;
    onOpenExport();
  };

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onTriggerSearch(selectedBook, searchQuery, 1);
  };

  return (
    <aside
      aria-label={ui.hadithStudio}
      className="order-2 flex min-w-0 flex-col rounded-2xl border border-[#1D3028] bg-[#0F1B16] shadow-md lg:sticky lg:top-[87px] lg:order-1 lg:max-h-[calc(100vh-103px)]"
    >
      {/* Numbered Stepper Tabs */}
      <div className="grid grid-cols-4 gap-1 rounded-t-2xl border-b border-[#1D3028] bg-[#0B1511] p-1.5">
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
              className={`flex min-h-[46px] flex-col items-center justify-center rounded-xl px-2 py-1.5 text-center transition-all ${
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

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 md:p-5">
        {activeStep === 1 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#F4F1EA]">{ui.hStep1Title}</h3>
              <p className="mt-0.5 text-xs text-[#9BA8A1] tabular-nums">
                {ui.isArabic
                  ? `${(hadithLibraryTotal || 51111).toLocaleString('ar-EG')} حديث موثق من 17 كتاباً من كتب السنة المعتمدة (البخاري، مسلم، السنن الأربع، موطأ مالك، مسند أحمد، سنن الدارمي، رياض الصالحين، مشكاة المصابيح، بلوغ المرام، الأدب المفرد، الشمائل المحمدية، الأربعون النووية والقدسية والدهلوية)`
                  : `${(hadithLibraryTotal || 51111).toLocaleString()} — ${ui.hStep1Sub}`}
              </p>
            </div>

            {/* Book Filter */}
            <div className="space-y-1.5">
              <label htmlFor="hadith-book-select" className="block text-xs font-semibold text-[#F4F1EA]">
                {ui.sourceBookLabel}
              </label>
              <select
                id="hadith-book-select"
                value={selectedBook}
                onChange={(e) => {
                  onBookChange(e.target.value);
                  onTriggerSearch(e.target.value, searchQuery, 1);
                }}
                className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 text-sm text-[#F4F1EA] focus:border-[#1E8A6B] focus:outline-none [&>option]:bg-[#0F1B16] [&>option]:text-[#F4F1EA]"
              >
                {HADITH_BOOKS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Keyword Search + Random */}
            <form onSubmit={handleSubmitSearch} className="flex gap-2">
              <div className="relative flex-1">
                <label htmlFor="hadith-search-input" className="sr-only">
                  {ui.searchBtn}
                </label>
                <input
                  id="hadith-search-input"
                  type="text"
                  value={searchQuery}
                  onChange={(e) => onSearchChange(e.target.value)}
                  placeholder={ui.hSearchPlaceholder}
                  className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] ps-9 pe-3 text-xs text-[#F4F1EA] placeholder:text-[#6E7F77] focus:border-[#1E8A6B] focus:outline-none"
                />
                <Search
                  className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-[#9BA8A1]"
                  aria-hidden="true"
                />
              </div>
              <button
                type="submit"
                disabled={isSearchingHadith}
                className="min-h-[40px] rounded-xl bg-[#17785D] px-3.5 text-xs font-bold text-white hover:bg-[#1E8A6B] whitespace-nowrap shrink-0"
              >
                {isSearchingHadith ? ui.searchingBtn : ui.searchBtn}
              </button>
              <button
                type="button"
                disabled={isSearchingHadith}
                onClick={() => onTriggerSearch(selectedBook, searchQuery, 1, true)}
                title={ui.randomBtn}
                className="flex min-h-[40px] items-center gap-1 rounded-xl border border-[#D4AF37]/50 bg-[#2A2411] px-2.5 text-xs font-bold text-[#F4E6C1] hover:bg-[#3A3217] whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Shuffle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{ui.randomBtn}</span>
              </button>
            </form>

            {/* Quick Topic Filters */}
            <div className="flex flex-wrap gap-1.5" role="group" aria-label={ui.hStep1Title}>
              {HADITH_TOPIC_FILTERS.map((topic) => {
                const active = (topic === 'الكل' && !searchQuery) || searchQuery === topic;
                return (
                  <button
                    key={topic}
                    type="button"
                    onClick={() => {
                      const nextQ = topic === 'الكل' ? '' : topic;
                      onSearchChange(nextQ);
                      onTriggerSearch(selectedBook, nextQ, 1);
                    }}
                    className={`min-h-[30px] rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? 'bg-[#D4AF37] text-[#0B1511]'
                        : 'border border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:border-[#1E8A6B] hover:text-[#F4F1EA]'
                    }`}
                  >
                    {topic === 'الكل' && !ui.isArabic ? ui.bgTypeAll : topic}
                  </button>
                );
              })}
            </div>

            {/* Real Results Counter */}
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="text-[#9BA8A1] tabular-nums">
                {isSearchingHadith ? (
                  ui.loadingHadithList
                ) : (
                  <>
                    {ui.hadithCountFound}{' '}
                    <strong className="text-[#66D1B0]">
                      {hadithTotalResults.toLocaleString()}
                    </strong>{' '}
                    {ui.hadithWord}
                  </>
                )}
              </span>
              <span className="text-[#7C8B83]">{ui.addAfterPrevHint}</span>
            </div>

            {/* Hadith Results List */}
            <div className="max-h-[300px] space-y-2 overflow-y-auto pe-1">
              {isSearchingHadith ? (
                <div className="flex items-center justify-center gap-2 py-10 text-xs text-[#9BA8A1]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#66D1B0]" aria-hidden="true" />
                  <span>{ui.loadingHadithList}</span>
                </div>
              ) : hadithResults.length === 0 ? (
                <p className="py-6 text-center text-xs text-[#9BA8A1]">{ui.noHadithFound}</p>
              ) : (
                hadithResults.map((item) => {
                  const inQueue = selectedQueue.some((q) => q.id === item.id);
                  return (
                    <div
                      key={item.id}
                      className="rounded-xl border border-[#1D3028] bg-[#0B1511] p-3 transition-colors hover:border-[#1E8A6B]/60"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-[#F4F1EA]">{item.title}</p>
                          <p className="mt-0.5 text-[11px] text-[#9BA8A1]">
                            {item.bookName} · #{item.number} · {item.grade}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onAddHadith(item)}
                          className="flex min-h-[32px] items-center gap-1 rounded-lg bg-[#17785D] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#1E8A6B] whitespace-nowrap shrink-0"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{inQueue ? ui.addAgain : ui.addAfter}</span>
                        </button>
                      </div>
                      <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[#CBD5CF]">
                        {item.text}
                      </p>
                    </div>
                  );
                })
              )}
            </div>

            {/* Pagination Bar */}
            {hadithTotalPages > 1 && (
              <div className="flex items-center justify-between border-t border-[#1D3028] pt-2 text-xs">
                <button
                  type="button"
                  disabled={hadithPage <= 1 || isSearchingHadith}
                  onClick={() => onTriggerSearch(selectedBook, searchQuery, hadithPage - 1)}
                  className="flex min-h-[34px] items-center gap-1 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2.5 font-semibold text-[#F4F1EA] hover:border-[#1E8A6B] disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
                  <span>{ui.prevPage}</span>
                </button>
                <span className="font-mono text-[11px] text-[#9BA8A1] tabular-nums">
                  {ui.pageWord} {hadithPage.toLocaleString()} {ui.ofWord} {hadithTotalPages.toLocaleString()}
                </span>
                <button
                  type="button"
                  disabled={hadithPage >= hadithTotalPages || isSearchingHadith}
                  onClick={() => onTriggerSearch(selectedBook, searchQuery, hadithPage + 1)}
                  className="flex min-h-[34px] items-center gap-1 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2.5 font-semibold text-[#F4F1EA] hover:border-[#1E8A6B] disabled:opacity-40"
                >
                  <span>{ui.nextPage}</span>
                  <ChevronLeft className="h-4 w-4 rtl:rotate-0 ltr:rotate-180" aria-hidden="true" />
                </button>
              </div>
            )}

            {/* Multi-Hadith Queue */}
            <div className="space-y-2 border-t border-[#1D3028] pt-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-bold text-[#F4F1EA]">
                  {ui.hadithQueueTitle} ({selectedQueue.length})
                </span>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#E7C873] tabular-nums">
                    {formatTimecode(totalDurationMs)}
                  </span>
                  {selectedQueue.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearQueue}
                      className="flex min-h-[28px] items-center gap-1 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2 text-[11px] font-semibold text-[#9BA8A1] transition-colors hover:border-red-500/50 hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>{ui.isArabic ? 'حذف الكل' : 'Clear all'}</span>
                    </button>
                  )}
                </div>
              </div>
              {selectedQueue.length === 0 ? (
                <p className="rounded-lg border border-dashed border-[#1D3028] bg-[#0B1511] px-3 py-3 text-xs text-[#9BA8A1]">
                  {ui.addHadithPrompt}
                </p>
              ) : (
                <div className="max-h-[140px] space-y-1.5 overflow-y-auto">
                  {selectedQueue.map((qItem, idx) => (
                    <div
                      key={`${qItem.id}-${idx}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-[#1D3028] bg-[#13221C] px-3 py-2 text-xs"
                    >
                      <span className="truncate font-medium text-[#F4F1EA]">
                        {idx + 1}. {qItem.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRemoveHadith(qItem.id)}
                        aria-label={`Remove ${qItem.title}`}
                        className="shrink-0 text-[#9BA8A1] hover:text-red-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Audible & Visual Separator Card ("الحديث الثاني، الحديث الثالث...") */}
            <div className="space-y-2.5 rounded-xl border border-[#1E8A6B]/50 bg-[#0B1511] p-3">
              <div className="flex items-center justify-between gap-2">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-bold text-[#F4F1EA]">
                  <input
                    type="checkbox"
                    checked={separatorEnabled}
                    onChange={(e) => onSeparatorEnabledChange(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#1E8A6B]"
                  />
                  <span>{ui.separatorToggle}</span>
                </label>
                <button
                  type="button"
                  disabled={!separatorEnabled || isPreviewingSeparator}
                  onClick={onPreviewSeparator}
                  className="inline-flex min-h-[28px] items-center gap-1 rounded-lg border border-[#D4AF37]/50 bg-[#2A2411] px-2 text-[11px] font-bold text-[#F4E6C1] hover:bg-[#3A3217] disabled:opacity-40 whitespace-nowrap shrink-0"
                >
                  {isPreviewingSeparator ? (
                    <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  ) : (
                    <Volume2 className="h-3 w-3" aria-hidden="true" />
                  )}
                  <span>{ui.separatorPreview}</span>
                </button>
              </div>
              <p className="text-[11px] leading-relaxed text-[#9BA8A1]">{ui.separatorDesc}</p>

              {separatorEnabled && (
                <div className="space-y-2 pt-1">
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                    {(
                      [
                        { id: 'intro', label: ui.sepStyleIntro },
                        { id: 'simple', label: ui.sepStyleSimple },
                        { id: 'numbered', label: ui.sepStyleNumbered },
                      ] as Array<{ id: HadithSeparatorStyle; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onSeparatorStyleChange(opt.id)}
                        className={`min-h-[34px] rounded-lg border px-2 py-1 text-[11px] font-semibold transition-colors ${
                          separatorStyle === opt.id
                            ? 'border-[#D4AF37] bg-[#2A2411] text-[#F4E6C1]'
                            : 'border-[#1D3028] bg-[#0F1B16] text-[#9BA8A1] hover:text-[#F4F1EA]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-[11px] text-[#CBD5CF]">
                    <input
                      type="checkbox"
                      checked={includeFirstSeparator}
                      onChange={(e) => onIncludeFirstSeparatorChange(e.target.checked)}
                      className="h-3.5 w-3.5 rounded accent-[#1E8A6B]"
                    />
                    <span>{ui.sepIncludeFirst}</span>
                  </label>
                </div>
              )}
            </div>
          </div>
        )}

        {activeStep === 2 && (
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-bold text-[#F4F1EA]">{ui.hStep2Title}</h3>
              <p className="mt-0.5 text-xs text-[#9BA8A1]">{ui.hStep2Sub}</p>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#F4F1EA]">
                {ui.chooseMaleNarrator}
              </span>
              <div className="space-y-2">
                {MALE_ARABIC_VOICES.map((voice) => {
                  const active = maleVoiceId === voice.id;
                  return (
                    <button
                      key={voice.id}
                      type="button"
                      onClick={() => onMaleVoiceChange(voice.id)}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-start transition-colors ${
                        active
                          ? 'border-[#1E8A6B] bg-[#14352B]'
                          : 'border-[#1D3028] bg-[#0B1511] hover:border-[#1E8A6B]/60'
                      }`}
                    >
                      <div className="min-w-0 pe-2">
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="text-xs font-bold text-[#F4F1EA]">{voice.name}</span>
                          <span className="text-[11px] font-semibold text-[#E7C873]">
                            {voice.description}
                          </span>
                        </p>
                      </div>
                      <span className="shrink-0 whitespace-nowrap rounded-md border border-[#1D3028] bg-[#13221C] px-2 py-0.5 text-[10px] font-bold text-[#66D1B0]">
                        {voice.dialect}
                      </span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={isLoadingVoicePreview}
                onClick={onPreviewMaleVoice}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#0B1511] shadow-xs hover:bg-[#E7C873] disabled:opacity-60"
              >
                {isLoadingVoicePreview ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    <span>{ui.preparingMaleVoice}</span>
                  </>
                ) : isPreviewingVoice ? (
                  <>
                    <Volume2 className="h-4 w-4 animate-pulse" aria-hidden="true" />
                    <span>{ui.stopVoicePreview}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{ui.previewMaleVoice}</span>
                  </>
                )}
              </button>
            </div>

            {/* Speech Speed */}
            <div className="space-y-1.5 border-t border-[#1D3028] pt-3">
              <span className="block text-xs font-semibold text-[#F4F1EA]">{ui.speechSpeedLabel}</span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'slow', label: ui.speedSlow },
                    { id: 'medium', label: ui.speedMedium },
                    { id: 'fast', label: ui.speedFast },
                  ] as Array<{ id: SpeechSpeed; label: string }>
                ).map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => onSpeechSpeedChange(sp.id)}
                    className={`min-h-[38px] rounded-xl border px-2 text-xs font-bold transition-colors ${
                      speechSpeed === sp.id
                        ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                        : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1]'
                    }`}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Ambient Sound Effects */}
            <div className="space-y-1.5 border-t border-[#1D3028] pt-3">
              <span className="block text-xs font-semibold text-[#F4F1EA]">{ui.ambientLabel}</span>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => onAmbientSoundChange('none')}
                  className={`min-h-[40px] rounded-xl border px-2 text-xs font-bold ${
                    ambientSound === 'none'
                      ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                      : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1]'
                  }`}
                >
                  {ui.ambientNone}
                </button>
                <button
                  type="button"
                  onClick={() => onAmbientSoundChange('rain')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold ${
                    ambientSound === 'rain'
                      ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                      : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1]'
                  }`}
                >
                  <CloudRain className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.ambientRain}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAmbientSoundChange('wind')}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-2 text-xs font-bold ${
                    ambientSound === 'wind'
                      ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                      : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1]'
                  }`}
                >
                  <Wind className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{ui.ambientWind}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {activeStep === 3 && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-1 rounded-xl border border-[#1D3028] bg-[#08110D] p-1">
              <button
                type="button"
                onClick={() => setStep3Tab('bg')}
                className={`min-h-[34px] rounded-lg px-1 text-xs font-bold ${
                  step3Tab === 'bg' ? 'bg-[#17785D] text-white' : 'text-[#9BA8A1]'
                }`}
              >
                {ui.hTabBg}
              </button>
              <button
                type="button"
                onClick={() => setStep3Tab('font')}
                className={`min-h-[34px] rounded-lg px-1 text-xs font-bold ${
                  step3Tab === 'font' ? 'bg-[#17785D] text-white' : 'text-[#9BA8A1]'
                }`}
              >
                {ui.hTabFont}
              </button>
              <button
                type="button"
                onClick={() => setStep3Tab('size')}
                className={`min-h-[34px] rounded-lg px-1 text-xs font-bold ${
                  step3Tab === 'size' ? 'bg-[#17785D] text-white' : 'text-[#9BA8A1]'
                }`}
              >
                {ui.hTabSize}
              </button>
            </div>

            {step3Tab === 'bg' && (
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
            )}

            {step3Tab === 'font' && (
              <TypographyStylePanel mode="hadith" style={style} onChange={onStyleChange} ui={ui} />
            )}

            {step3Tab === 'size' && (
              <div className="space-y-3">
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
                    ) : selectedQueue.length === 0 ? (
                      <p className="text-[11px] text-[#D9C9A0]">{ui.addHadithPrompt}</p>
                    ) : null}
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5 rounded-xl border border-[#1E8A6B]/40 bg-[#14352B]/70 px-3 py-2 text-[11px] font-semibold text-[#AEE5D2]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                    {ui.exportReadyLabel}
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
                  {ui.exportHadithMp4}
                </button>
              </div>
            )}
          </div>
        )}
        {activeStep === 4 && <StudioOverlaysPanel style={style} onChange={onStyleChange} />}
      </div>

      {/* Step Footer Navigation: pinned to the bottom of the panel so "Next Step" is always reachable */}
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
          {activeStep === 4 ? 'الإضافات' : `${ui.stepOf} ${activeStep} / 3`}
        </span>
        {activeStep < 3 ? (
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
