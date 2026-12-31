import React, { useEffect, useRef, useState } from 'react';
import { Check, CheckSquare, Film, Image as ImageIcon, Repeat, Search, Shuffle } from 'lucide-react';
import { MEDIA_CATEGORIES } from '../data/mediaCatalog';
import type { BgLoopMode, MediaAsset } from '../types/studio';
import type { UiStrings } from '../utils/i18n';

interface BackgroundPickerPanelProps {
  assets: MediaAsset[];
  selectedAssets: MediaAsset[];
  onToggleAsset: (asset: MediaAsset) => void;
  onSearchMedia: (query: string, category: string, typeFilter?: 'all' | 'video' | 'image') => void;
  onAddRandomVideos?: (count: number) => void;
  onSelectAllVisible?: () => void;
  totalHits?: number;
  poolTotal?: number;
  isSearching: boolean;
  loopMode: BgLoopMode;
  onLoopModeChange: (mode: BgLoopMode) => void;
  overlayDarkness: number;
  onOverlayDarknessChange: (val: number) => void;
  ui: UiStrings;
}

export const BackgroundPickerPanel: React.FC<BackgroundPickerPanelProps> = ({
  assets,
  selectedAssets,
  onToggleAsset,
  onSearchMedia,
  onAddRandomVideos,
  onSelectAllVisible,
  totalHits = 0,
  poolTotal = 0,
  isSearching,
  loopMode,
  onLoopModeChange,
  overlayDarkness,
  onOverlayDarknessChange,
  ui,
}) => {
  const [query, setQuery] = useState('');
  const [activeCat, setActiveCat] = useState('all');
  // Default to both photos and videos so the whole background pool is visible immediately
  const [typeFilter, setTypeFilter] = useState<'all' | 'video' | 'image'>('all');
  const [visibleCount, setVisibleCount] = useState(40);
  const gridContainerRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const loopOptions: Array<{ id: BgLoopMode; label: string; desc: string }> = [
    { id: 'auto-rotate', label: ui.bgLoopRotate, desc: ui.bgLoopRotateDesc },
    { id: 'full-continuous', label: ui.bgLoopFull, desc: ui.bgLoopFullDesc },
    { id: 'auto-extend', label: ui.bgLoopExtend, desc: ui.bgLoopExtendDesc },
    { id: 'single-hold', label: ui.bgLoopSingle, desc: ui.bgLoopSingleDesc },
  ];

  useEffect(() => {
    setVisibleCount(40);
  }, [assets]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = gridContainerRef.current;
    if (!sentinel || !root || visibleCount >= assets.length) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisibleCount((prev) => Math.min(assets.length, prev + 40));
        }
      },
      { root, rootMargin: '220px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [assets.length, visibleCount]);

  const visibleAssets = assets.slice(0, visibleCount);
  const displayTotal = Math.max(assets.length, totalHits, poolTotal);

  const handleCategoryClick = (catId: string, catQuery: string) => {
    setActiveCat(catId);
    onSearchMedia(query || catQuery, catId, typeFilter);
  };

  const handleTypeChange = (nextType: 'all' | 'video' | 'image') => {
    setTypeFilter(nextType);
    const cat = MEDIA_CATEGORIES.find((c) => c.id === activeCat);
    onSearchMedia(query || cat?.query || 'calm nature', activeCat, nextType);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchMedia(query || 'calm nature', activeCat, typeFilter);
  };

  return (
    <div className="space-y-4">
      {/* Smart Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <label htmlFor="bg-search-input" className="sr-only">
            {ui.searchBtn}
          </label>
          <input
            id="bg-search-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={ui.bgSearchPlaceholder}
            className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] ps-9 pe-3 text-xs text-[#F4F1EA] placeholder:text-[#6E7F77] focus:border-[#1E8A6B] focus:outline-none"
          />
          <Search
            className="pointer-events-none absolute top-1/2 start-3 h-4 w-4 -translate-y-1/2 text-[#9BA8A1]"
            aria-hidden="true"
          />
        </div>
        <button
          type="submit"
          disabled={isSearching}
          className="min-h-[40px] rounded-xl bg-[#17785D] px-3.5 text-xs font-bold text-white transition-colors hover:bg-[#1E8A6B] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          {isSearching ? ui.searchingBtn : ui.searchBtn}
        </button>
      </form>

      <p className="rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 py-2 text-[11px] leading-relaxed text-[#9BA8A1]">
        {ui.bgHalalNote}
      </p>

      {/* Media Type Tabs (Videos first & default!) */}
      <div className="grid grid-cols-3 gap-1.5" role="group" aria-label={ui.hTabBg}>
        {(
          [
            { id: 'video', label: ui.bgTypeVideo },
            { id: 'all', label: ui.bgTypeAll },
            { id: 'image', label: ui.bgTypeImage },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => handleTypeChange(tab.id)}
            className={`min-h-[36px] rounded-xl border px-1.5 text-xs font-bold transition-colors ${
              typeFilter === tab.id
                ? 'border-[#1E8A6B] bg-[#17785D] text-white'
                : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:text-[#F4F1EA]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Quick Category Buttons */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={ui.hTabBg}>
        {MEDIA_CATEGORIES.map((cat) => {
          const isActive = activeCat === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryClick(cat.id, cat.query)}
              className={`min-h-[30px] rounded-lg px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#D4AF37] text-[#0B1511]'
                  : 'border border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:border-[#1E8A6B] hover:text-[#F4F1EA]'
              }`}
            >
              {ui.isArabic ? cat.label : cat.id === 'all' ? ui.bgTypeAll : cat.id}
            </button>
          );
        })}
      </div>

      {/* 4 Clear Playback Modes including full-continuous */}
      <div className="space-y-2 border-t border-[#1D3028] pt-3">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-[#F4F1EA]">
          <Repeat className="h-3.5 w-3.5 text-[#66D1B0]" aria-hidden="true" />
          <span>{ui.bgLoopTitle}</span>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          {loopOptions.map((opt) => {
            const active = loopMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onLoopModeChange(opt.id)}
                className={`rounded-xl border px-3 py-2 text-start transition-colors ${
                  active
                    ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                    : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:text-[#F4F1EA]'
                }`}
              >
                <p className="text-[11px] font-bold leading-snug">{opt.label}</p>
                <p className={`mt-0.5 text-[10px] leading-relaxed ${active ? 'text-[#AEE5D2]' : 'text-[#7C8B83]'}`}>
                  {opt.desc}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Overlay Darkness Control */}
      <div className="space-y-1.5 border-t border-[#1D3028] pt-3">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="overlay-darkness-slider" className="font-semibold text-[#F4F1EA]">
            {ui.overlayDarknessLabel}
          </label>
          <span className="font-mono font-bold text-[#66D1B0] tabular-nums">{overlayDarkness}%</span>
        </div>
        <input
          id="overlay-darkness-slider"
          type="range"
          min={0}
          max={80}
          step={5}
          value={overlayDarkness}
          onChange={(e) => onOverlayDarknessChange(Number(e.target.value))}
          className="h-2 w-full cursor-pointer accent-[#1E8A6B]"
        />
      </div>

      {/* Quick Multi-Scene Actions */}
      {(onAddRandomVideos || onSelectAllVisible) && (
        <div className="grid grid-cols-2 gap-1.5">
          {onAddRandomVideos && (
            <button
              type="button"
              disabled={isSearching}
              onClick={() => onAddRandomVideos(20)}
              className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#D4AF37]/45 bg-[#2A2411] px-2.5 py-1.5 text-[11px] font-bold text-[#F4E6C1] transition-colors hover:bg-[#3A3217] disabled:opacity-50"
            >
              <Shuffle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{ui.add20Random}</span>
            </button>
          )}
          {onSelectAllVisible && (
            <button
              type="button"
              onClick={onSelectAllVisible}
              className="flex min-h-[36px] items-center justify-center gap-1.5 rounded-xl border border-[#1D3028] bg-[#0B1511] px-2.5 py-1.5 text-[11px] font-bold text-[#F4F1EA] transition-colors hover:border-[#1E8A6B]"
            >
              <CheckSquare className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
              <span className="truncate">{ui.selectAllVisible}</span>
            </button>
          )}
        </div>
      )}

      {/* Library Count Header */}
      <div className="flex items-center justify-between gap-2 text-[11px] text-[#9BA8A1] tabular-nums">
        <span>
          {ui.availableDirectly}{' '}
          <strong className="text-[#F4F1EA]">{assets.length.toLocaleString()}</strong>{' '}
          {displayTotal > assets.length ? `/ ${displayTotal.toLocaleString()}` : ''}
        </span>
        <span className="font-bold text-[#66D1B0] whitespace-nowrap">
          {ui.selectedForLoop} {selectedAssets.length}
        </span>
      </div>

      {/* Media Grid (instant preview on click!) */}
      <div
        ref={gridContainerRef}
        className="grid max-h-[480px] grid-cols-2 gap-2.5 overflow-y-auto pe-1"
      >
        {visibleAssets.map((asset) => {
          const isSelected = selectedAssets.some((s) => s.id === asset.id);
          return (
            <button
              key={asset.id}
              type="button"
              onClick={() => onToggleAsset(asset)}
              aria-pressed={isSelected}
              className={`group relative flex flex-col overflow-hidden rounded-xl border text-start transition-all ${
                isSelected
                  ? 'border-[#1E8A6B] bg-[#14352B] ring-1 ring-[#1E8A6B]/40'
                  : 'border-[#1D3028] bg-[#0B1511] hover:border-[#1E8A6B]/70'
              }`}
            >
              <div className="relative aspect-video w-full overflow-hidden bg-[#13221C]">
                {asset.previewUrl ? (
                  <img
                    src={asset.previewUrl}
                    alt={asset.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-[#14352B] text-[#66D1B0]">
                    <Film className="h-6 w-6" aria-hidden="true" />
                  </div>
                )}
                {isSelected && (
                  <span className="absolute top-1.5 end-1.5 flex h-5 w-5 items-center justify-center rounded-md bg-[#17785D] text-white shadow-xs">
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                )}
              </div>
              <div className="p-2">
                <p className="truncate text-xs font-semibold text-[#F4F1EA]">{asset.title}</p>
                <p className="mt-0.5 flex items-center gap-1 text-[11px] text-[#9BA8A1] tabular-nums">
                  {asset.type === 'video' ? (
                    <Film className="h-3 w-3 text-[#66D1B0]" aria-hidden="true" />
                  ) : (
                    <ImageIcon className="h-3 w-3 text-[#E7C873]" aria-hidden="true" />
                  )}
                  <span>{asset.type === 'video' ? ui.videoLabel : ui.photoLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {asset.durationSec} {ui.secUnit}
                  </span>
                </p>
              </div>
            </button>
          );
        })}
        {visibleCount < assets.length && (
          <div ref={sentinelRef} className="col-span-2 h-6" aria-hidden="true" />
        )}
      </div>
    </div>
  );
};
