import React from 'react';
import { BookOpen, Download, Film, Globe, LogOut, ScrollText, UserRound } from 'lucide-react';
import type { StudioMode } from '../types/studio';
import { WORLD_LANGUAGES, type UiLangCode, type UiStrings } from '../utils/i18n';

interface TopBarProps {
  mode: StudioMode;
  onModeChange: (mode: StudioMode) => void;
  uiLang: UiLangCode;
  onUiLangChange: (lang: UiLangCode) => void;
  ui: UiStrings;
  onOpenExport: () => void;
  onOpenSavedVideos: () => void;
  isExporting: boolean;
  accountName?: string | null;
  onLogout?: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  onModeChange,
  uiLang,
  onUiLangChange,
  ui,
  onOpenExport,
  onOpenSavedVideos,
  isExporting,
  accountName,
  onLogout,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1D3028] bg-[#0B1511]/95 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex max-w-[1720px] flex-wrap items-center justify-between gap-x-2 gap-y-2 px-3 py-2 sm:px-4 sm:py-3 lg:flex-nowrap lg:gap-5 lg:px-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="order-1 flex min-w-0 items-center gap-1.5 sm:gap-2">
          <img src="/icon.svg" alt="" className="h-8 w-8 shrink-0 rounded-[10px] shadow-[0_0_14px_rgba(212,169,79,0.35)] sm:h-9 sm:w-9" />
          <span className="truncate text-[13px] font-bold tracking-tight text-[#F4F1EA] sm:text-sm md:text-base">
            {ui.appName}
          </span>
        </div>

        {/* Zone 2: Studio Navigation Switcher */}
        <nav
          aria-label="أقسام الاستوديو"
          className="order-3 grid w-full grid-cols-2 gap-1 rounded-xl border border-[#1D3028] bg-[#08110D] p-1 lg:order-2 lg:flex lg:w-auto lg:min-w-0 lg:items-center"
        >
          <button
            type="button"
            onClick={() => onModeChange('quran')}
            aria-current={mode === 'quran' ? 'page' : undefined}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 sm:min-h-[40px] sm:gap-2 sm:px-3 md:px-4 md:text-sm ${
              mode === 'quran'
                ? 'bg-[#17785D] text-white shadow-xs'
                : 'text-[#9BA8A1] hover:text-[#F4F1EA]'
            }`}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate">{ui.quranStudio}</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('hadith')}
            aria-current={mode === 'hadith' ? 'page' : undefined}
            className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors whitespace-nowrap shrink-0 sm:min-h-[40px] sm:gap-2 sm:px-3 md:px-4 md:text-sm ${
              mode === 'hadith'
                ? 'bg-[#17785D] text-white shadow-xs'
                : 'text-[#9BA8A1] hover:text-[#F4F1EA]'
            }`}
          >
            <ScrollText className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
            <span className="truncate">{ui.hadithStudio}</span>
          </button>
        </nav>

        {/* Zone 3: Language Switcher + Primary Actions */}
        <div className="order-2 flex shrink-0 items-center gap-1 sm:gap-2 lg:order-3">
          <div className="flex h-[36px] items-center gap-1 rounded-xl border border-[#1D3028] bg-[#13221C] px-1.5 transition-colors focus-within:border-[#1E8A6B] sm:h-[40px] sm:px-2.5">
            <Globe
              className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]"
              aria-hidden="true"
            />
            <label htmlFor="ui-language-select" className="sr-only">
              اختر لغة الموقع
            </label>
            <select
              id="ui-language-select"
              value={uiLang}
              onChange={(e) => onUiLangChange(e.target.value as UiLangCode)}
              className="max-w-[82px] cursor-pointer bg-transparent py-1 text-xs font-semibold text-[#F4F1EA] focus:outline-none sm:max-w-[120px] [&>option]:bg-[#0F1B16] [&>option]:text-[#F4F1EA]"
            >
              {WORLD_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeName}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenSavedVideos}
            className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1D3028] bg-[#13221C] px-2 py-1.5 text-xs font-semibold text-[#F4F1EA] hover:border-[#1E8A6B] sm:min-h-[40px] sm:px-3"
            title={ui.savedLibrary}
            aria-label={ui.savedLibrary}
          >
            <Film className="h-4 w-4 text-[#E7C873] shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">{ui.savedLibrary}</span>
          </button>

          {accountName ? (
            <div className="flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#1D3028] bg-[#13221C] px-2 py-1.5 sm:min-h-[40px] sm:px-3">
              <UserRound className="h-4 w-4 shrink-0 text-[#66D1B0]" aria-hidden="true" />
              <span
                className="max-w-[90px] truncate text-xs font-semibold text-[#F4F1EA] sm:max-w-[140px]"
                title={`${ui.accountBadge}: ${accountName}`}
              >
                {accountName}
              </span>
              {onLogout ? (
                <button
                  type="button"
                  onClick={onLogout}
                  className="ml-1 flex items-center gap-1 rounded-lg border border-[#1D3028] bg-[#08110D] px-2 py-1 text-[11px] font-bold text-[#F0B9B9] transition-colors hover:border-[#B95C5C] hover:text-[#FFD7D7]"
                  title={ui.logoutBtn}
                  aria-label={ui.logoutBtn}
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{ui.logoutBtn}</span>
                </button>
              ) : null}
            </div>
          ) : null}

        </div>
      </div>
    </header>
  );
};
