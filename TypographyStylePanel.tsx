import React from 'react';
import { QURAN_FONTS } from '../data/quranCatalog';
import { HADITH_FONTS } from '../data/hadithCatalog';
import type { StudioMode, TextPosition, VideoStyleSettings } from '../types/studio';
import { QURAN_TRANSLATION_OPTIONS, type UiStrings } from '../utils/i18n';

interface TypographyStylePanelProps {
  mode: StudioMode;
  style: VideoStyleSettings;
  onChange: (patch: Partial<VideoStyleSettings>) => void;
  ui: UiStrings;
}

const MAIN_PRESET_COLORS = [
  { hex: '#FFFFFF', label: 'White' },
  { hex: '#000000', label: 'Black' },
  { hex: '#F4F1EA', label: 'Ivory' },
  { hex: '#E7C873', label: 'Gold' },
  { hex: '#A7F3D0', label: 'Mint' },
];

const META_PRESET_COLORS = [
  { hex: '#E7C873', label: 'Gold' },
  { hex: '#FFFFFF', label: 'White' },
  { hex: '#000000', label: 'Black' },
  { hex: '#BFE6D6', label: 'Soft Green' },
  { hex: '#E2E8F0', label: 'Silver' },
];

export const TypographyStylePanel: React.FC<TypographyStylePanelProps> = ({
  mode,
  style,
  onChange,
  ui,
}) => {
  const fonts = mode === 'quran' ? QURAN_FONTS : HADITH_FONTS;

  return (
    <div className="space-y-4">
      {/* Font Library */}
      <div className="space-y-1.5">
        <label htmlFor="font-family-select" className="block text-xs font-semibold text-[#F4F1EA]">
          {mode === 'quran' ? ui.quranFontLabel : ui.hadithFontLabel}
        </label>
        <select
          id="font-family-select"
          value={style.fontFamily}
          onChange={(e) => onChange({ fontFamily: e.target.value })}
          className="h-10 w-full rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 text-sm text-[#F4F1EA] focus:border-[#1E8A6B] focus:outline-none [&>option]:bg-[#0F1B16] [&>option]:text-[#F4F1EA]"
        >
          {fonts.map((f) => (
            <option key={f.id} value={f.id}>
              {f.label}
            </option>
          ))}
        </select>
      </div>

      {/* Font Size */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <label htmlFor="font-size-slider" className="font-semibold text-[#F4F1EA]">
            {ui.fontSizeLabel}
          </label>
          <span className="font-mono font-semibold text-[#66D1B0] tabular-nums">
            {style.fontSize} px
          </span>
        </div>
        <input
          id="font-size-slider"
          type="range"
          min={26}
          max={72}
          step={2}
          value={style.fontSize}
          onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
          className="h-2 w-full cursor-pointer accent-[#1E8A6B]"
        />
      </div>

      {/* Main Text Color (including pure Black #000000!) */}
      <div className="space-y-2">
        <span className="block text-xs font-semibold text-[#F4F1EA]">
          {mode === 'quran' ? ui.verseTextColorLabel : ui.hadithTextColorLabel}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {MAIN_PRESET_COLORS.map((c) => {
            const active = style.textColor.toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => onChange({ textColor: c.hex })}
                aria-label={c.label}
                title={c.label}
                className={`h-9 w-9 rounded-lg border transition-transform ${
                  active
                    ? 'scale-105 border-[#D4AF37] ring-2 ring-[#D4AF37]/45'
                    : 'border-[#334A40]'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
          <label className="flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2.5 text-xs font-medium text-[#F4F1EA] hover:border-[#1E8A6B]">
            <span>{ui.customColor}</span>
            <input
              type="color"
              value={style.textColor}
              onChange={(e) => onChange({ textColor: e.target.value })}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
              aria-label={ui.customColor}
            />
          </label>
        </div>
      </div>

      {/* Secondary Header / Surah / Reciter Color */}
      <div className="space-y-2 border-t border-[#1D3028] pt-3">
        <span className="block text-xs font-semibold text-[#F4F1EA]">
          {mode === 'quran' ? ui.metaColorQuranLabel : ui.metaColorHadithLabel}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {META_PRESET_COLORS.map((c) => {
            const active = (style.metaTextColor || '#E7C873').toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={c.hex}
                type="button"
                onClick={() => onChange({ metaTextColor: c.hex })}
                aria-label={c.label}
                title={c.label}
                className={`h-8 w-8 rounded-lg border transition-transform ${
                  active
                    ? 'scale-105 border-[#D4AF37] ring-2 ring-[#D4AF37]/45'
                    : 'border-[#334A40]'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
          <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2 text-xs text-[#F4F1EA] hover:border-[#1E8A6B]">
            <span>{ui.customColor}</span>
            <input
              type="color"
              value={style.metaTextColor || '#E7C873'}
              onChange={(e) => onChange({ metaTextColor: e.target.value })}
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
              aria-label={ui.customColor}
            />
          </label>
        </div>
      </div>

      {/* Subtitle / Translation / Narrator Color */}
      <div className="space-y-2 border-t border-[#1D3028] pt-3">
        <span className="block text-xs font-semibold text-[#F4F1EA]">
          {mode === 'quran' ? ui.translationColorLabel : ui.narratorGradeColorLabel}
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {MAIN_PRESET_COLORS.map((c) => {
            const active = (style.translationColor || '#F4F1EA').toLowerCase() === c.hex.toLowerCase();
            return (
              <button
                key={`tr-${c.hex}`}
                type="button"
                onClick={() => onChange({ translationColor: c.hex })}
                aria-label={c.label}
                title={c.label}
                className={`h-8 w-8 rounded-lg border transition-transform ${
                  active
                    ? 'scale-105 border-[#D4AF37] ring-2 ring-[#D4AF37]/45'
                    : 'border-[#334A40]'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            );
          })}
          <label className="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[#1D3028] bg-[#0B1511] px-2 text-xs text-[#F4F1EA] hover:border-[#1E8A6B]">
            <span>{ui.customColor}</span>
            <input
              type="color"
              value={style.translationColor || '#F4F1EA'}
              onChange={(e) => onChange({ translationColor: e.target.value })}
              className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
              aria-label={ui.customColor}
            />
          </label>
        </div>
      </div>

      {/* Position Control */}
      <div className="space-y-1.5 border-t border-[#1D3028] pt-3">
        <span className="block text-xs font-semibold text-[#F4F1EA]">{ui.textPosLabel}</span>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'top', label: ui.posTop },
              { id: 'center', label: ui.posCenter },
              { id: 'bottom', label: ui.posBottom },
            ] as Array<{ id: TextPosition; label: string }>
          ).map((pos) => (
            <button
              key={pos.id}
              type="button"
              onClick={() => onChange({ position: pos.id })}
              className={`min-h-[38px] rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors ${
                style.position === pos.id
                  ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                  : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:text-[#F4F1EA]'
              }`}
            >
              {pos.label}
            </button>
          ))}
        </div>
      </div>

      {/* Toggles: Shadow, Stroke, Corner Meta, Reciter Name, Multi-language Translation */}
      <div className="grid grid-cols-1 gap-2 border-t border-[#1D3028] pt-3">
        <label className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 py-2 text-xs font-medium text-[#F4F1EA]">
          <span>{ui.toggleShadow}</span>
          <input
            type="checkbox"
            checked={style.shadowEnabled}
            onChange={(e) => onChange({ shadowEnabled: e.target.checked })}
            className="h-4 w-4 shrink-0 accent-[#1E8A6B]"
          />
        </label>

        <label className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 py-2 text-xs font-medium text-[#F4F1EA]">
          <span>{ui.toggleStroke}</span>
          <input
            type="checkbox"
            checked={style.strokeEnabled}
            onChange={(e) => onChange({ strokeEnabled: e.target.checked })}
            className="h-4 w-4 shrink-0 accent-[#1E8A6B]"
          />
        </label>

        <label className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 py-2 text-xs font-medium text-[#F4F1EA]">
          <span>{mode === 'quran' ? ui.toggleCornerQuran : ui.toggleCornerHadith}</span>
          <input
            type="checkbox"
            checked={style.showCornerMeta}
            onChange={(e) => onChange({ showCornerMeta: e.target.checked })}
            className="h-4 w-4 shrink-0 accent-[#1E8A6B]"
          />
        </label>

        <label className="flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-xl border border-[#1D3028] bg-[#0B1511] px-3 py-2 text-xs font-medium text-[#F4F1EA]">
          <span>{mode === 'quran' ? ui.toggleReciterQuran : ui.toggleReciterHadith}</span>
          <input
            type="checkbox"
            checked={style.showReciterName}
            onChange={(e) => onChange({ showReciterName: e.target.checked })}
            className="h-4 w-4 shrink-0 accent-[#1E8A6B]"
          />
        </label>

        {mode === 'quran' && (
          <div className="space-y-2 rounded-xl border border-[#1D3028] bg-[#0B1511] p-3">
            <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-semibold text-[#F4F1EA]">
              <span>{ui.toggleTranslation}</span>
              <input
                type="checkbox"
                checked={style.showTranslation}
                onChange={(e) => onChange({ showTranslation: e.target.checked })}
                className="h-4 w-4 shrink-0 accent-[#1E8A6B]"
              />
            </label>
            {style.showTranslation && (
              <div className="space-y-1 pt-1">
                <label
                  htmlFor="translation-lang-select"
                  className="block text-[11px] font-medium text-[#9BA8A1]"
                >
                  {ui.translationLangLabel}
                </label>
                <select
                  id="translation-lang-select"
                  value={style.translationLang || 'en.sahih'}
                  onChange={(e) => onChange({ translationLang: e.target.value })}
                  className="h-9 w-full rounded-lg border border-[#1D3028] bg-[#13221C] px-2.5 text-xs text-[#F4F1EA] focus:border-[#1E8A6B] focus:outline-none [&>option]:bg-[#0F1B16] [&>option]:text-[#F4F1EA]"
                >
                  {QURAN_TRANSLATION_OPTIONS.map((opt) => (
                    <option key={opt.edition} value={opt.edition}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
