import React from 'react';
import { AlertTriangle, CheckCircle2, Download, Loader2, Lock, X, AlertCircle, Zap } from 'lucide-react';
import type { AspectRatio, ExportProgressState } from '../types/studio';
import { formatEtaArabic, type ExportLayout } from '../utils/exportPlanner';
import type { UiStrings } from '../utils/i18n';

// All ratios the studio supports, so the modal always reflects the studio's current choice
const ASPECT_OPTIONS: AspectRatio[] = ['16:9', '9:16', '1:1', '4:5', '4:3', '3:4', '21:9', '2:3'];

export interface ExportPlanPreview {
  count: number;
  labels: string[];
  longExport: boolean;
  mergeable?: boolean;
  mergedCount?: number;
  singleAllowed?: boolean;
  estimatedSizeText?: string;
  expectedFiles?: number;
}

interface ExportModalProps {
  isOpen: boolean;
  state: ExportProgressState;
  quality: '1080p' | '720p';
  onQualityChange: (q: '1080p' | '720p') => void;
  layout: ExportLayout;
  onLayoutChange: (layout: ExportLayout) => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onClose: () => void;
  ui: UiStrings;
  planPreview?: ExportPlanPreview;
  nativeEngine?: boolean;
  cloudEngine?: boolean;
  canStartExport?: boolean;
  aspectRatio?: AspectRatio;
  onAspectRatioChange?: (aspectRatio: AspectRatio) => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  state,
  quality,
  onQualityChange,
  layout,
  onLayoutChange,
  onStartExport,
  onCancelExport,
  onClose,
  ui,
  planPreview,
  nativeEngine = false,
  cloudEngine = false,
  canStartExport = true,
  aspectRatio = '16:9',
  onAspectRatioChange,
}) => {
  if (!isOpen) return null;

  const isRunning =
    state.status === 'preparing' || state.status === 'rendering' || state.status === 'muxing';
  const isPlanning = state.status === 'idle' || state.status === 'cancelled';
  // While idle the plan preview is authoritative; after a run the reported file count wins.
  const totalParts = isPlanning
    ? planPreview?.count ?? 1
    : state.totalParts ?? planPreview?.count ?? 1;
  const isMultipart = totalParts > 1;
  const isLayoutChoiceOpen = isMultipart && Boolean(planPreview?.mergeable);
  const completedParts = state.completedParts ?? [];
  const fillTemplate = (template: string, count: number) => template.replace('{count}', String(count));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-[#1D3028] bg-[#0F1B16] p-6 text-start shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#1D3028] pb-3">
          <h2 id="export-modal-title" className="text-base font-bold text-[#F4F1EA]">
            {ui.exportModalTitle}
          </h2>
          <button
            type="button"
            onClick={isRunning ? onCancelExport : onClose}
            aria-label={ui.closeBtn}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#9BA8A1] hover:bg-[#13221C] hover:text-[#F4F1EA]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 min-h-0 space-y-5 overflow-y-auto">
          {state.status === 'idle' || state.status === 'cancelled' ? (
            <>
              <p className="text-sm leading-relaxed text-[#9BA8A1]">
                {cloudEngine
                  ? ui.exportCloudDesc
                  : nativeEngine
                  ? ui.exportNativeDesc
                  : ui.exportModalDesc}
              </p>

              {nativeEngine || cloudEngine ? (
                <div className="inline-flex items-center gap-1.5 rounded-lg border border-[#1E8A6B]/50 bg-[#14352B]/70 px-2.5 py-1.5 text-[11px] font-semibold text-[#AEE5D2]">
                  <Zap className="h-3.5 w-3.5 shrink-0 text-[#E7C873]" aria-hidden="true" />
                  {cloudEngine ? ui.exportCloudBadge : ui.exportNativeBadge}
                </div>
              ) : null}

              {isLayoutChoiceOpen && planPreview ? (
                <div className="space-y-2">
                  <span className="block text-xs font-semibold text-[#F4F1EA]">
                    {ui.exportLayoutLabel}
                  </span>
                  <div className="space-y-2" role="radiogroup" aria-label={ui.exportLayoutLabel}>
                    {(
                      [
                        {
                          id: 'separate' as ExportLayout,
                          title: ui.exportLayoutSeparateTitle,
                          hint: fillTemplate(ui.exportLayoutSeparateHint, planPreview.count),
                          disabled: false,
                        },
                        {
                          id: 'grouped' as ExportLayout,
                          title: ui.exportLayoutMergedTitle,
                          hint: fillTemplate(
                            ui.exportLayoutMergedHint,
                            planPreview.mergedCount ?? planPreview.count
                          ),
                          disabled: false,
                        },
                        {
                          id: 'single' as ExportLayout,
                          title: ui.exportLayoutSingleTitle,
                          hint: planPreview.singleAllowed
                            ? ui.exportLayoutSingleHint.replace(
                                '{size}',
                                planPreview.estimatedSizeText || ''
                              )
                            : ui.exportLayoutSingleBlockedHint.replace(
                                '{size}',
                                planPreview.estimatedSizeText || ''
                              ),
                          disabled: !planPreview.singleAllowed,
                        },
                      ]
                    ).map((option) => {
                      const selected = layout === option.id && !option.disabled;
                      return (
                        <button
                          key={option.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          disabled={option.disabled}
                          onClick={() => onLayoutChange(option.id)}
                          className={`w-full rounded-xl border p-3 text-start transition-colors ${
                            selected
                              ? 'border-[#1E8A6B] bg-[#14352B]'
                              : 'border-[#1D3028] bg-[#0B1511]'
                          } ${option.disabled ? 'cursor-not-allowed opacity-60' : 'hover:border-[#2A4A3D]'}`}
                        >
                          <span className="flex items-center gap-2 text-xs font-bold text-[#F4F1EA]">
                            {option.disabled ? (
                              <Lock className="h-3.5 w-3.5 shrink-0 text-[#9BA8A1]" aria-hidden="true" />
                            ) : selected ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                            ) : null}
                            {option.title}
                          </span>
                          <span className="mt-1 block text-[11px] leading-relaxed text-[#9BA8A1]">
                            {option.hint}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {isMultipart && planPreview && layout === 'separate' ? (
                <div className="space-y-2 rounded-xl border border-[#1D3028] bg-[#0B1511] p-3.5">
                  <p className="text-xs leading-relaxed text-[#D6E4DD]">
                    {fillTemplate(ui.exportPartsIntro, planPreview.count)}
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#9BA8A1]">
                    {nativeEngine || cloudEngine ? ui.exportServerFilesNote : ui.exportPartsFilenamesNote}
                  </p>
                  <ul className="flex flex-wrap gap-1.5 pt-1">
                    {planPreview.labels.map((label) => (
                      <li
                        key={label}
                        className="rounded-lg border border-[#1D3028] bg-[#0F1B16] px-2 py-1 text-[11px] font-semibold text-[#D4AF37]"
                      >
                        {label}
                      </li>
                    ))}
                    {planPreview.count > planPreview.labels.length ? (
                      <li className="px-1 py-1 text-[11px] text-[#9BA8A1]">
                        +{planPreview.count - planPreview.labels.length}
                      </li>
                    ) : null}
                  </ul>
                </div>
              ) : null}

              {isMultipart && planPreview && layout !== 'separate' ? (
                <div className="space-y-1.5 rounded-xl border border-[#1D3028] bg-[#0B1511] p-3.5">
                  <p className="text-xs leading-relaxed text-[#D6E4DD]">
                    {layout === 'grouped'
                      ? fillTemplate(
                          ui.exportLayoutMergedSummary,
                          planPreview.mergedCount ?? planPreview.count
                        )
                      : ui.exportLayoutSingleSummary.replace(
                          '{size}',
                          planPreview.estimatedSizeText || ''
                        )}
                  </p>
                  <p className="text-[11px] leading-relaxed text-[#9BA8A1]">
                    {nativeEngine || cloudEngine ? ui.exportServerFilesNote : ui.exportPartsFilenamesNote}
                  </p>
                </div>
              ) : null}

              {planPreview?.longExport ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#2A2110]/70 p-3.5">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                  <p className="text-[11px] leading-relaxed text-[#F0DFA8]">{ui.exportLongWarning}</p>
                </div>
              ) : null}

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#F4F1EA]">{ui.exportAspectLabel}</span>
                <div
                  className="grid grid-cols-4 gap-2"
                  role="radiogroup"
                  aria-label={ui.exportAspectLabel}
                >
                  {ASPECT_OPTIONS.map((ratio) => {
                    const selected = aspectRatio === ratio;
                    const hint =
                      ratio === '9:16'
                        ? ui.exportAspectVertical.replace(ratio, '').trim()
                        : ratio === '16:9'
                        ? ui.exportAspectHorizontal.replace(ratio, '').trim()
                        : '';
                    return (
                      <button
                        key={ratio}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => onAspectRatioChange?.(ratio)}
                        className={`flex min-h-[48px] flex-col items-center justify-center rounded-xl border px-1.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                          selected
                            ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                            : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1] hover:border-[#2A4A3D]'
                        }`}
                      >
                        <span dir="ltr">{ratio}</span>
                        {hint ? <span className="text-[10px] font-semibold opacity-80">{hint}</span> : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-semibold text-[#F4F1EA]">{ui.exportQualityLabel}</span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => onQualityChange('1080p')}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      quality === '1080p'
                        ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                        : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1]'
                    }`}
                  >
                    {ui.q1080}
                  </button>
                  <button
                    type="button"
                    onClick={() => onQualityChange('720p')}
                    className={`min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition-colors ${
                      quality === '720p'
                        ? 'border-[#1E8A6B] bg-[#14352B] text-[#E6F7F0]'
                        : 'border-[#1D3028] bg-[#0B1511] text-[#9BA8A1]'
                    }`}
                  >
                    {ui.q720}
                  </button>
                </div>
              </div>

              {!canStartExport ? (
                <div className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/40 bg-[#2A2110]/70 p-3.5">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#D4AF37]" aria-hidden="true" />
                  <div>
                    <p className="text-xs font-bold text-[#F0DFA8]">{ui.exportStepsGateTitle}</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-[#D9C9A0]">
                      {ui.exportStepsGateHint}
                    </p>
                  </div>
                </div>
              ) : null}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] rounded-xl border border-[#1D3028] px-4 py-2 text-xs font-semibold text-[#9BA8A1] hover:text-[#F4F1EA]"
                >
                  {ui.cancelBtn}
                </button>
                <button
                  type="button"
                  onClick={onStartExport}
                  disabled={!canStartExport}
                  className={`min-h-[42px] rounded-xl px-5 py-2 text-xs font-bold shadow-xs ${
                    canStartExport
                      ? 'bg-[#17785D] text-white hover:bg-[#1E8A6B]'
                      : 'cursor-not-allowed bg-[#233B31] text-[#6E7F77]'
                  }`}
                >
                  {ui.startProcessingMp4}
                </button>
              </div>
            </>
          ) : null}

          {isRunning && (
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <Loader2 className="mt-0.5 h-5 w-5 shrink-0 animate-spin text-[#66D1B0]" aria-hidden="true" />
                <p className="text-sm font-semibold leading-relaxed text-[#F4F1EA]">{state.message}</p>
              </div>

              <div className="space-y-2">
                <div className="h-3 w-full overflow-hidden rounded-full bg-[#08110D]">
                  <div
                    className="h-full bg-[#1E8A6B] transition-all duration-300"
                    style={{ width: `${state.percent}%` }}
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-[#9BA8A1] tabular-nums">
                  <span>
                    {ui.percentLabel} <strong className="text-[#F4F1EA]">{state.percent}%</strong>
                  </span>
                  {isMultipart ? (
                    <span>
                      {ui.exportPartsCounterLabel}{' '}
                      <strong className="text-[#F4F1EA]">
                        {state.currentPart ?? 1} / {totalParts}
                      </strong>
                    </span>
                  ) : (
                    <span>
                      {ui.chunksLabel} {state.currentChunk} / {state.totalChunks}
                    </span>
                  )}
                  <span>
                    {ui.etaLabel} {formatEtaArabic(state.etaSeconds)}
                  </span>
                </div>
              </div>

              {isMultipart && completedParts.length > 0 ? (
                <div className="rounded-xl border border-[#1D3028] bg-[#0B1511] p-3">
                  <p className="text-[11px] font-semibold text-[#D6E4DD]">
                    {ui.exportCompletedPartsLabel} {completedParts.length} / {totalParts}
                  </p>
                  <ul className="mt-2 max-h-28 space-y-1 overflow-y-auto pe-1">
                    {completedParts.slice(-6).map((p) => (
                      <li key={p.index} className="flex items-center gap-1.5 text-[11px] text-[#9BA8A1]">
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                        <span className="truncate">{p.filename}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {isMultipart && state.downloadUrl ? (
                <a
                  href={state.downloadUrl}
                  download={state.downloadFilename || 'islamic-video.mp4'}
                  className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#D4AF37] underline decoration-dotted underline-offset-4 hover:text-[#E7C873]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {ui.exportLatestFileLabel.replace('{name}', state.downloadFilename || 'MP4')}
                  </span>
                </a>
              ) : null}

              <div className="flex justify-end pt-2">
                <button
                  type="button"
                  onClick={onCancelExport}
                  className="min-h-[40px] rounded-xl border border-[#1D3028] px-4 py-2 text-xs font-semibold text-[#9BA8A1] hover:text-[#F4F1EA]"
                >
                  {ui.stopCancelExport}
                </button>
              </div>
            </div>
          )}

          {state.status === 'completed' && isMultipart ? (
            <div className="space-y-4">
              <div className="flex items-start gap-3 rounded-xl border border-[#1E8A6B]/50 bg-[#14352B] p-3.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                <p className="text-sm font-semibold leading-relaxed text-[#F4F1EA]">{state.message}</p>
              </div>

              {state.savedToFolder ? (
                <p className="text-xs text-[#9BA8A1]">
                  {ui.exportSavedToFolderLabel}{' '}
                  <strong className="text-[#F4F1EA]">{state.savedToFolder}</strong>
                </p>
              ) : (
                <p className="text-[11px] leading-relaxed text-[#9BA8A1]">
                  {cloudEngine ? ui.exportCloudFilesNote : ui.exportAutoDownloadsNote}
                </p>
              )}

              <ul className="max-h-44 space-y-1 overflow-y-auto rounded-xl border border-[#1D3028] bg-[#0B1511] p-3 pe-2">
                {completedParts.map((p) => (
                  <li
                    key={p.index}
                    className="flex items-center justify-between gap-2 text-[11px] text-[#D6E4DD]"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                      <span className="truncate">{p.filename}</span>
                    </span>
                    {p.downloadUrl ? (
                      <a
                        href={p.downloadUrl}
                        download={p.filename}
                        className="shrink-0 rounded-md border border-[#D4AF37]/40 px-2 py-0.5 text-[10px] font-bold text-[#E7C873] transition-colors hover:bg-[#D4AF37]/10"
                      >
                        {ui.exportDownloadLabel}
                      </a>
                    ) : null}
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] rounded-xl border border-[#1D3028] px-4 py-2 text-xs font-semibold text-[#9BA8A1] hover:text-[#F4F1EA]"
                >
                  {ui.closeBtn}
                </button>
                {state.downloadUrl ? (
                  <a
                    href={state.downloadUrl}
                    download={state.downloadFilename || 'islamic-video.mp4'}
                    className="flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2 text-xs font-bold text-[#0B1511] hover:bg-[#E7C873]"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>{ui.downloadFinalMp4}</span>
                  </a>
                ) : null}
              </div>
            </div>
          ) : null}

          {state.status === 'completed' && !isMultipart && state.downloadUrl && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-[#1E8A6B]/50 bg-[#14352B] p-3.5">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                <p className="text-sm font-semibold text-[#F4F1EA]">{state.message}</p>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[42px] rounded-xl border border-[#1D3028] px-4 py-2 text-xs font-semibold text-[#9BA8A1] hover:text-[#F4F1EA]"
                >
                  {ui.closeBtn}
                </button>
                <a
                  href={state.downloadUrl}
                  download={state.downloadFilename || 'islamic-video.mp4'}
                  className="flex min-h-[42px] items-center gap-2 rounded-xl bg-[#D4AF37] px-5 py-2 text-xs font-bold text-[#0B1511] hover:bg-[#E7C873]"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>{ui.downloadFinalMp4}</span>
                </a>
              </div>
            </div>
          )}

          {state.status === 'error' && (
            <div className="space-y-4">
              <div className="flex items-center gap-3 rounded-xl border border-red-500/40 bg-red-950/40 p-3.5">
                <AlertCircle className="h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
                <p className="text-sm text-red-200">
                  {state.error || state.message || 'تعذر إكمال عملية التصدير. أعد المحاولة.'}
                </p>
              </div>
              {completedParts.length > 0 ? (
                <ul className="max-h-32 space-y-1 overflow-y-auto rounded-xl border border-[#1D3028] bg-[#0B1511] p-3">
                  {completedParts.map((p) => (
                    <li key={p.index} className="flex items-center gap-2 text-[11px] text-[#D6E4DD]">
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#66D1B0]" aria-hidden="true" />
                      <span className="truncate">{p.filename}</span>
                    </li>
                  ))}
                </ul>
              ) : null}
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[40px] rounded-xl border border-[#1D3028] px-4 py-2 text-xs font-semibold text-[#9BA8A1]"
                >
                  {ui.closeBtn}
                </button>
                <button
                  type="button"
                  onClick={onStartExport}
                  className="min-h-[40px] rounded-xl bg-[#17785D] px-4 py-2 text-xs font-bold text-white"
                >
                  {ui.retryBtn}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
