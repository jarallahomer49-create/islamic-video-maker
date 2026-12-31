import React, { useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Loader2, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import type {
  BgLoopMode,
  HadithSlide,
  MediaAsset,
  QuranVerse,
  StudioMode,
  VideoStyleSettings,
} from '../types/studio';
import { renderStudioFrame } from '../utils/canvasRenderer';
import { getTranslationDir, type UiStrings } from '../utils/i18n';
import {
  findActiveSlideAtTime,
  findActiveVerseAtTime,
  formatTimecode,
  getBackgroundAtTime,
} from '../utils/timeline';

interface LivePreviewCanvasProps {
  mode: StudioMode;
  verses: QuranVerse[];
  hadithSlides: HadithSlide[];
  totalDurationMs: number;
  currentTimeMs: number;
  isPlaying: boolean;
  isAudioLoading?: boolean;
  isMuted: boolean;
  onTogglePlay: () => void;
  onSeek: (timeMs: number) => void;
  onToggleMute: () => void;
  style: VideoStyleSettings;
  backgrounds: MediaAsset[];
  previewBgOverride?: MediaAsset | null;
  bgLoopMode: BgLoopMode;
  reciterName?: string;
  ui: UiStrings;
  onOpenExport: () => void;
}

export const LivePreviewCanvas: React.FC<LivePreviewCanvasProps> = ({
  mode,
  verses,
  hadithSlides,
  totalDurationMs,
  currentTimeMs,
  isPlaying,
  isAudioLoading = false,
  isMuted,
  onTogglePlay,
  onSeek,
  onToggleMute,
  style,
  backgrounds,
  previewBgOverride = null,
  bgLoopMode,
  reciterName,
  ui,
  onOpenExport,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bgImageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const bgVideoRef = useRef<HTMLVideoElement | null>(null);
  const [mediaTick, setMediaTick] = useState(0);
  const ambientClockRef = useRef(0);

  const scheduledBgInfo = getBackgroundAtTime(currentTimeMs, backgrounds, bgLoopMode, totalDurationMs);
  const activeBg = !isPlaying && previewBgOverride ? previewBgOverride : scheduledBgInfo.asset;
  const activeBgInfo =
    !isPlaying && previewBgOverride
      ? { asset: previewBgOverride, localTimeSec: 0, crossfadeAlpha: 0 }
      : scheduledBgInfo;

  const quranCycleMs = verses.length > 0 ? verses[verses.length - 1].endMs : 0;
  const effectiveVerseTimeMs =
    quranCycleMs > 0 && currentTimeMs >= quranCycleMs ? currentTimeMs % quranCycleMs : currentTimeMs;
  const activeVerseInfo = findActiveVerseAtTime(verses, effectiveVerseTimeMs);
  const activeSlideInfo = findActiveSlideAtTime(hadithSlides, currentTimeMs);

  // Preload active & queued preview images and redraw immediately once decoded
  useEffect(() => {
    const targets = activeBg ? [activeBg, ...backgrounds.slice(0, 8)] : backgrounds.slice(0, 8);
    for (const bg of targets) {
      if (bg.previewUrl && !bgImageCacheRef.current.has(bg.id)) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => setMediaTick((t) => t + 1);
        img.src = bg.previewUrl;
        bgImageCacheRef.current.set(bg.id, img);
      }
    }
  }, [activeBg, backgrounds]);

  // Manage live HTMLVideoElement so real Pixabay HD videos ALWAYS decode, play, and paint instantly
  useEffect(() => {
    if (!activeBg || activeBg.type !== 'video' || activeBg.url.startsWith('procedural://')) {
      if (bgVideoRef.current) {
        bgVideoRef.current.pause();
      }
      return;
    }

    let video = bgVideoRef.current;
    if (!video) {
      video = document.createElement('video');
      video.crossOrigin = 'anonymous';
      video.muted = true;
      video.defaultMuted = true;
      video.playsInline = true;
      video.setAttribute('playsinline', '');
      video.setAttribute('webkit-playsinline', '');
      video.preload = 'auto';
      bgVideoRef.current = video;
    }

    video.loop = true;

    const onReady = () => {
      setMediaTick((t) => t + 1);
      // Always gently animate the video right inside the preview canvas so the user sees live motion immediately!
      void video?.play().catch(() => {});
    };

    video.addEventListener('loadeddata', onReady);
    video.addEventListener('canplay', onReady);
    video.addEventListener('seeked', onReady);

    if (video.dataset.assetId !== activeBg.id) {
      video.dataset.assetId = activeBg.id;
      video.src = activeBg.url;
      video.load();
    }

    // Play video continuously in preview so user immediately sees moving background (zero need to click Play first!)
    void video.play().catch(() => {});

    return () => {
      video?.removeEventListener('loadeddata', onReady);
      video?.removeEventListener('canplay', onReady);
      video?.removeEventListener('seeked', onReady);
    };
  }, [activeBg]);

  // Continuous lightweight render loop while displaying a moving video (real MP4 or procedural)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewDims = (() => {
      switch (style.aspectRatio) {
        case '9:16':
          return { w: 540, h: 960 };
        case '1:1':
          return { w: 720, h: 720 };
        case '4:5':
          return { w: 640, h: 800 };
        case '3:4':
          return { w: 600, h: 800 };
        case '4:3':
          return { w: 800, h: 600 };
        case '21:9':
          return { w: 1050, h: 450 };
        case '2:3':
          return { w: 560, h: 840 };
        case '16:9':
        default:
          return { w: 960, h: 540 };
      }
    })();

    if (canvas.width !== previewDims.w || canvas.height !== previewDims.h) {
      canvas.width = previewDims.w;
      canvas.height = previewDims.h;
    }

    const drawFrame = (animTimeMs: number) => {
      const bgImg = activeBg ? bgImageCacheRef.current.get(activeBg.id) || null : null;
      renderStudioFrame({
        ctx,
        width: previewDims.w,
        height: previewDims.h,
        timeMs: animTimeMs,
        localBgSec: isPlaying ? activeBgInfo.localTimeSec : animTimeMs / 1000,
        mode,
        verse: activeVerseInfo.verse,
        hadithSlide: activeSlideInfo.slide,
        style,
        backgroundAsset: activeBg,
        bgImageElement: bgImg,
        bgVideoElement: bgVideoRef.current,
        crossfadeAlpha: activeBgInfo.crossfadeAlpha,
        reciterName,
        translationDir: getTranslationDir(style.translationLang),
      });
    };

    drawFrame(isPlaying ? currentTimeMs : ambientClockRef.current);

    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() =>
        drawFrame(isPlaying ? currentTimeMs : ambientClockRef.current)
      );
    }

    // Keep repainting smoothly when showing a video or procedural animated scene
    const shouldAnimate = activeBg?.type === 'video';
    if (!shouldAnimate) return;

    let rafId = 0;
    const startWall = performance.now();
    const baseClock = ambientClockRef.current;

    const loop = (now: number) => {
      const animMs = isPlaying ? currentTimeMs : baseClock + (now - startWall);
      ambientClockRef.current = animMs;
      drawFrame(animMs);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    mode,
    currentTimeMs,
    isPlaying,
    style,
    activeBg,
    activeBgInfo.localTimeSec,
    activeBgInfo.crossfadeAlpha,
    activeVerseInfo.verse,
    activeSlideInfo.slide,
    reciterName,
    mediaTick,
  ]);

  const stageAspectClass = (() => {
    switch (style.aspectRatio) {
      case '9:16':
        return 'aspect-[9/16] max-h-[46vh] w-auto sm:max-h-[58vh] md:max-h-[64vh]';
      case '1:1':
        return 'aspect-square max-h-[44vh] w-auto sm:max-h-[58vh] md:max-h-[62vh]';
      case '4:5':
        return 'aspect-[4/5] max-h-[46vh] w-auto sm:max-h-[58vh] md:max-h-[64vh]';
      case '3:4':
        return 'aspect-[3/4] max-h-[46vh] w-auto sm:max-h-[58vh] md:max-h-[64vh]';
      case '4:3':
        return 'aspect-[4/3] w-full max-w-[880px]';
      case '21:9':
        return 'aspect-[21/9] w-full max-w-[1080px]';
      case '2:3':
        return 'aspect-[2/3] max-h-[46vh] w-auto sm:max-h-[58vh] md:max-h-[64vh]';
      case '16:9':
      default:
        return 'aspect-video w-full max-w-[1000px]';
    }
  })();

  const statusLine =
    mode === 'quran'
      ? activeVerseInfo.verse
        ? `${activeVerseInfo.verse.surahName} · ${ui.ayahUnit} ${activeVerseInfo.verse.numberInSurah}`
        : ui.loadingVerses
      : activeSlideInfo.slide
      ? activeSlideInfo.slide.kind === 'separator'
        ? `${ui.separatorBadge} · ${activeSlideInfo.slide.text} — ${activeSlideInfo.slide.hadithTitle}`
        : `${activeSlideInfo.slide.bookName} · ${activeSlideInfo.slide.hadithTitle} (${
            activeSlideInfo.slide.slideIndex + 1
          }/${activeSlideInfo.slide.totalSlidesForHadith})`
      : ui.addHadithPrompt;

  return (
    <section
      aria-label={ui.livePreview}
      className="order-1 flex min-w-0 flex-col rounded-2xl border border-[#1D3028] bg-[#0F1B16] p-4 shadow-md md:p-5 lg:order-2"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#1D3028] pb-3">
        <div>
          <h2 className="text-sm font-bold text-[#F4F1EA]">{ui.livePreview}</h2>
          <p className="mt-0.5 text-xs text-[#9BA8A1]">{statusLine}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 text-xs text-[#9BA8A1] tabular-nums">
          {activeBg && (
            <span className="inline-flex items-center gap-1 rounded-md border border-[#1D3028] bg-[#13221C] px-2 py-0.5 text-[11px] font-medium text-[#66D1B0]">
              {activeBg.type === 'video' ? (
                <Film className="h-3 w-3" aria-hidden="true" />
              ) : (
                <ImageIcon className="h-3 w-3 text-[#E7C873]" aria-hidden="true" />
              )}
              <span className="max-w-[140px] truncate">
                {activeBg.type === 'video' ? ui.videoBadge : ui.photoBadge}
              </span>
            </span>
          )}
          <span>
            {ui.dimensions}: <strong className="text-[#F4F1EA]">{style.aspectRatio}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {ui.duration}:{' '}
            <strong className="font-mono text-[#E7C873]">{formatTimecode(totalDurationMs)}</strong>
          </span>
        </div>
      </div>

      {/* Deep obsidian stage frame around live canvas */}
      <div className="relative flex min-h-[210px] flex-1 items-center justify-center rounded-xl bg-[#070E0B] p-3 ring-1 ring-[#1D3028] sm:min-h-[320px] md:min-h-[520px] md:p-6">
        <div className={`relative overflow-hidden rounded-lg border border-white/10 shadow-2xl ${stageAspectClass}`}>
          <canvas
            ref={canvasRef}
            data-testid="preview-canvas"
            data-state={isPlaying ? 'playing' : 'paused'}
            className="block h-full w-full object-contain"
          />
          {isAudioLoading && (
            <div className="absolute inset-x-0 bottom-3 flex justify-center">
              <div className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/40 bg-[#08110D]/90 px-3 py-1.5 text-xs text-[#F4E6C1] backdrop-blur-sm">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                <span>{ui.preparingAudio}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-3 border-t border-[#1D3028] pt-4">
        <div className="flex items-center gap-3" dir="ltr">
          <span className="w-16 font-mono text-xs font-medium text-[#F4F1EA] tabular-nums">
            {formatTimecode(currentTimeMs)}
          </span>
          <label htmlFor="timeline-scrubber" className="sr-only">
            شريط التمرير الزمني
          </label>
          <input
            id="timeline-scrubber"
            type="range"
            min={0}
            max={Math.max(1000, totalDurationMs)}
            step={250}
            value={Math.min(currentTimeMs, Math.max(1000, totalDurationMs))}
            onChange={(e) => onSeek(Number(e.target.value))}
            className="h-2 flex-1 cursor-pointer accent-[#1E8A6B]"
          />
          <span className="w-16 text-right font-mono text-xs text-[#9BA8A1] tabular-nums">
            {formatTimecode(totalDurationMs)}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              className="flex min-h-[42px] items-center gap-2 rounded-xl bg-[#17785D] px-5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#1E8A6B]"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-4 w-4" aria-hidden="true" />
                  <span>{ui.pausePreview}</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>{ui.playPreview}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSeek(0)}
              aria-label="إعادة المعاينة للبداية"
              title="العودة للبداية"
              className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#1D3028] bg-[#13221C] text-[#F4F1EA] transition-colors hover:border-[#1E8A6B] hover:text-[#66D1B0]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              aria-label={isMuted ? 'إلغاء كتم الصوت' : 'كتم الصوت'}
              title={isMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
              className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-[#1D3028] bg-[#13221C] text-[#F4F1EA] transition-colors hover:border-[#1E8A6B]"
            >
              {isMuted ? (
                <VolumeX className="h-4 w-4 text-red-400" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-[#66D1B0]" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
