import type {
  HadithSlide,
  MediaAsset,
  QuranVerse,
  StudioOverlaySetting,
  StudioMode,
  VideoStyleSettings,
} from '../types/studio';
import { drawStudioOverlays, overlaySuppressesLegacyMetadata } from './studioOverlays';

export async function preloadStudioOverlayImages(
  overlays: StudioOverlaySetting[] = []
): Promise<Record<string, CanvasImageSource>> {
  const images = overlays.filter((overlay) => overlay.imageData);
  if (images.length === 0 || typeof Image === 'undefined') return {};

  const loaded = await Promise.all(images.map(async (overlay) => {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(`تعذر تحميل صورة الإضافة: ${overlay.id}`));
      image.src = overlay.imageData!;
    });
    return [overlay.id, image] as const;
  }));
  return Object.fromEntries(loaded);
}

export interface RenderFrameInput {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  timeMs: number;
  localBgSec: number;
  mode: StudioMode;
  verse: QuranVerse | null;
  hadithSlide: HadithSlide | null;
  style: VideoStyleSettings;
  backgroundAsset: MediaAsset | null;
  bgImageElement?: HTMLImageElement | null;
  bgVideoElement?: HTMLVideoElement | null;
  crossfadeAlpha?: number;
  durationMs?: number;
  reciterName?: string;
  translationDir?: 'rtl' | 'ltr';
  /** Draws only the dimming layers and text, so FFmpeg can composite them over the real video. */
  transparentBackground?: boolean;
  overlayImages?: Record<string, CanvasImageSource>;
}

function drawCoverImage(
  ctx: CanvasRenderingContext2D,
  source: HTMLImageElement | HTMLVideoElement,
  srcW: number,
  srcH: number,
  destW: number,
  destH: number,
  zoomScale = 1,
  panX = 0,
  panY = 0
) {
  if (!srcW || !srcH) return;
  const srcRatio = srcW / srcH;
  const destRatio = destW / destH;
  let drawW = destW;
  let drawH = destH;
  if (srcRatio > destRatio) {
    drawH = destH * zoomScale;
    drawW = drawH * srcRatio;
  } else {
    drawW = destW * zoomScale;
    drawH = drawW / srcRatio;
  }
  const dx = (destW - drawW) / 2 + panX;
  const dy = (destH - drawH) / 2 + panY;
  ctx.drawImage(source, dx, dy, drawW, drawH);
}

function drawProceduralAtmosphericLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  assetUrl: string,
  timeSec: number
) {
  const kind = assetUrl.replace('procedural://', '');

  if (kind === 'rain-forest' || kind === 'waterfall-mist') {
    // Gentle diagonal rain streaks + soft mist drift
    ctx.save();
    ctx.strokeStyle = 'rgba(220, 235, 225, 0.22)';
    ctx.lineWidth = Math.max(1, width * 0.0012);
    const count = 85;
    for (let i = 0; i < count; i++) {
      const seed = (i * 9301 + 49297) % 233280;
      const rx = (seed / 233280) * width;
      const speed = 0.65 + (i % 5) * 0.14;
      const ry = (((i * 0.137 + timeSec * speed) % 1.2) - 0.1) * height;
      const len = height * (0.025 + (i % 3) * 0.012);
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.18, ry + len);
      ctx.stroke();
    }

    // Drifting low mist band
    const mistGrad = ctx.createLinearGradient(0, height * 0.62, 0, height);
    const pulse = 0.12 + 0.06 * Math.sin(timeSec * 0.5);
    mistGrad.addColorStop(0, 'rgba(180, 200, 188, 0)');
    mistGrad.addColorStop(1, `rgba(18, 28, 22, ${pulse + 0.25})`);
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, height * 0.6, width, height * 0.4);
    ctx.restore();
    return;
  }

  if (kind === 'night-stars') {
    // Subtle twinkling stars over desert night sky
    ctx.save();
    for (let i = 0; i < 65; i++) {
      const sx = (((i * 173 + 31) % 997) / 997) * width;
      const sy = (((i * 313 + 79) % 991) / 991) * height * 0.72;
      const twinkle = 0.25 + 0.65 * Math.abs(Math.sin(timeSec * (0.8 + (i % 4) * 0.35) + i));
      const radius = Math.max(1, width * (0.001 + (i % 3) * 0.0005));
      ctx.fillStyle = `rgba(248, 236, 200, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (kind === 'ocean-twilight') {
    // Subtle golden twilight shimmer ripples across lower half
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const y = height * (0.56 + i * 0.023);
      const waveOffset = Math.sin(timeSec * 1.1 + i * 0.7) * width * 0.03;
      const w = width * (0.18 + (i % 4) * 0.05);
      const x = width * 0.5 - w / 2 + waveOffset;
      const alpha = 0.08 + 0.06 * Math.sin(timeSec * 1.4 + i);
      ctx.fillStyle = `rgba(218, 178, 108, ${alpha.toFixed(3)})`;
      ctx.fillRect(x, y, w, Math.max(1.5, height * 0.002));
    }
    ctx.restore();
    return;
  }

  // clouds-dawn / mountain-sky: soft drifting veil
  ctx.save();
  const driftX = ((timeSec * 12) % (width * 0.4)) - width * 0.2;
  const veil = ctx.createRadialGradient(
    width * 0.5 + driftX,
    height * 0.38,
    width * 0.05,
    width * 0.5 + driftX,
    height * 0.38,
    width * 0.65
  );
  veil.addColorStop(0, 'rgba(244, 232, 205, 0.12)');
  veil.addColorStop(1, 'rgba(244, 232, 205, 0)');
  ctx.fillStyle = veil;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let currentLine = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${currentLine} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      currentLine = candidate;
    } else {
      lines.push(currentLine);
      currentLine = words[i];
    }
  }
  lines.push(currentLine);
  return lines;
}

export function renderStudioFrame(input: RenderFrameInput): void {
  const {
    ctx,
    width,
    height,
    timeMs,
    localBgSec,
    mode,
    verse,
    hadithSlide,
    style,
    backgroundAsset,
    bgImageElement,
    bgVideoElement,
    crossfadeAlpha = 0,
    durationMs,
    reciterName,
    translationDir = 'ltr',
    transparentBackground = false,
    overlayImages,
  } = input;

  ctx.save();
  ctx.clearRect(0, 0, width, height);

  // 1. Base Background Layer
  const fallbackGrad = ctx.createLinearGradient(0, 0, 0, height);
  fallbackGrad.addColorStop(0, '#16241E');
  fallbackGrad.addColorStop(0.5, '#1F3129');
  fallbackGrad.addColorStop(1, '#121C17');
  ctx.fillStyle = fallbackGrad;
  if (!transparentBackground) ctx.fillRect(0, 0, width, height);

  // Ken Burns smooth motion factor (1.0 -> 1.10)
  const kbProgress = 0.5 - 0.5 * Math.cos((localBgSec / 25) * Math.PI * 2);
  const kbScale = 1 + kbProgress * 0.09;
  const kbPanX = Math.sin(localBgSec * 0.12) * width * 0.015;
  const kbPanY = Math.cos(localBgSec * 0.09) * height * 0.012;

  if (transparentBackground) {
    // The background comes from the video input in FFmpeg
  } else if (
    bgVideoElement &&
    bgVideoElement.readyState >= 2 &&
    bgVideoElement.videoWidth > 0 &&
    backgroundAsset?.type === 'video' &&
    !backgroundAsset.url.startsWith('procedural://')
  ) {
    drawCoverImage(
      ctx,
      bgVideoElement,
      bgVideoElement.videoWidth,
      bgVideoElement.videoHeight,
      width,
      height,
      1.01
    );
  } else if (bgImageElement && bgImageElement.complete && bgImageElement.naturalWidth > 0) {
    const isKenBurns = backgroundAsset?.type === 'image' || backgroundAsset?.url.startsWith('procedural://');
    drawCoverImage(
      ctx,
      bgImageElement,
      bgImageElement.naturalWidth,
      bgImageElement.naturalHeight,
      width,
      height,
      isKenBurns ? kbScale : 1.02,
      isKenBurns ? kbPanX : 0,
      isKenBurns ? kbPanY : 0
    );
  }

  // Procedural live nature motion when using built-in procedural videos
  if (backgroundAsset?.url.startsWith('procedural://')) {
    drawProceduralAtmosphericLayer(ctx, width, height, backgroundAsset.url, timeMs / 1000);
  }

  // Seamless crossfade dim near loop transition
  if (crossfadeAlpha > 0) {
    ctx.fillStyle = `rgba(10, 14, 12, ${(crossfadeAlpha * 0.45).toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Overlay Darkness Scrim (0% - 80%)
  const darkness = Math.max(0, Math.min(80, style.overlayDarkness)) / 100;
  if (darkness > 0) {
    ctx.fillStyle = `rgba(6, 9, 8, ${darkness.toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);
  }

  // Subtle radial vignette for focal readability
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.25,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.24)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  const metaColor = style.metaTextColor || '#E7C873';
  const transColor = style.translationColor || '#F0EBE0';
  const hideLegacyMetadata =
    style.overlays?.some((overlay) => overlaySuppressesLegacyMetadata(overlay.id, mode)) || false;

  const isDarkColor = (hex: string) => {
    const clean = hex.replace('#', '');
    if (clean.length !== 6) return false;
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return (r * 299 + g * 587 + b * 114) / 1000 < 90;
  };
  const mainIsDark = isDarkColor(style.textColor || '#FFFFFF');
  const metaIsDark = isDarkColor(metaColor);

  // 3. Corner Metadata (Surah + Ayah OR Hadith Book + Slide) + Optional Reciter Name
  if (!hideLegacyMetadata && (style.showCornerMeta || (style.showReciterName && reciterName))) {
    const padX = width * 0.055;
    const padY = height * 0.05;
    const metaSize = Math.round(Math.min(width, height) * 0.025);
    ctx.save();
    ctx.textBaseline = 'top';
    ctx.font = `600 ${metaSize}px "Cairo", sans-serif`;
    ctx.shadowColor = metaIsDark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.8)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = metaColor;

    if (style.showCornerMeta) {
      let cornerText = '';
      if (mode === 'quran' && verse) {
        cornerText = `${verse.surahName} · الآية ${verse.numberInSurah}`;
      } else if (mode === 'hadith' && hadithSlide) {
        cornerText =
          hadithSlide.kind === 'separator'
            ? hadithSlide.bookName
            : `${hadithSlide.bookName} · ${hadithSlide.slideIndex + 1} / ${hadithSlide.totalSlidesForHadith}`;
      }
      if (cornerText) {
        ctx.direction = 'rtl';
        ctx.textAlign = 'right';
        ctx.fillText(cornerText, width - padX, padY);
      }
    }

    if (style.showReciterName && reciterName) {
      ctx.direction = 'rtl';
      ctx.textAlign = 'left';
      ctx.font = `600 ${Math.max(14, Math.round(metaSize * 0.92))}px "Cairo", sans-serif`;
      const label = mode === 'quran' ? `القارئ: ${reciterName}` : `الراوي: ${reciterName}`;
      ctx.fillText(label, padX, padY);
    }

    ctx.restore();
  }

  // 3b. Dedicated Ornamental Title Card for Hadith Separator Slides (e.g., "الحديث الثاني")
  if (mode === 'hadith' && hadithSlide?.kind === 'separator') {
    const scaleFactor = Math.min(width, height) / 1080;
    const titleSize = Math.round(Math.max(40, style.fontSize * 1.38) * scaleFactor * 1.18);
    const subtitleSize = Math.max(18, Math.round(titleSize * 0.36));
    const badgeSize = Math.max(15, Math.round(titleSize * 0.25));
    const centerX = width / 2;
    const centerY = height / 2;
    const lineHalfW = Math.min(width * 0.28, titleSize * 3.4);

    // Subtle deep emerald focus band behind the divider card
    ctx.save();
    const cardGrad = ctx.createRadialGradient(
      centerX,
      centerY,
      Math.min(width, height) * 0.05,
      centerX,
      centerY,
      Math.min(width, height) * 0.56
    );
    cardGrad.addColorStop(0, 'rgba(8, 22, 16, 0.72)');
    cardGrad.addColorStop(1, 'rgba(8, 17, 13, 0.0)');
    ctx.fillStyle = cardGrad;
    ctx.fillRect(0, 0, width, height);

    // Ornamental top & bottom burnished gold lines with centered diamond
    const drawOrnamentLine = (y: number) => {
      ctx.save();
      const grad = ctx.createLinearGradient(centerX - lineHalfW, y, centerX + lineHalfW, y);
      grad.addColorStop(0, 'rgba(212, 175, 55, 0)');
      grad.addColorStop(0.35, 'rgba(231, 200, 115, 0.85)');
      grad.addColorStop(0.5, 'rgba(231, 200, 115, 1)');
      grad.addColorStop(0.65, 'rgba(231, 200, 115, 0.85)');
      grad.addColorStop(1, 'rgba(212, 175, 55, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = Math.max(1.5, 2.5 * scaleFactor);
      ctx.beginPath();
      ctx.moveTo(centerX - lineHalfW, y);
      ctx.lineTo(centerX + lineHalfW, y);
      ctx.stroke();

      // Center diamond
      const d = Math.max(5, 7 * scaleFactor);
      ctx.fillStyle = metaColor;
      ctx.beginPath();
      ctx.moveTo(centerX, y - d);
      ctx.lineTo(centerX + d, y);
      ctx.lineTo(centerX, y + d);
      ctx.lineTo(centerX - d, y);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const topLineY = centerY - titleSize * 1.15;
    const bottomLineY = centerY + titleSize * 0.92;
    drawOrnamentLine(topLineY);
    drawOrnamentLine(bottomLineY);

    ctx.direction = 'rtl';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Small top label ("الحديث التالي" or "بداية الحديث" for ordinal 1)
    ctx.font = `600 ${badgeSize}px "Cairo", sans-serif`;
    ctx.fillStyle = '#66D1B0';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.85)';
    ctx.shadowBlur = 10;
    const badgeLabel =
      hadithSlide.separatorOrdinal === 1 ? '✦  حديث نبوي شريف  ✦' : '✦  الحديث التالي  ✦';
    ctx.fillText(badgeLabel, centerX, topLineY - badgeSize * 1.6);

    // Big bold Arabic ordinal ("الحديث الثاني")
    ctx.font = `700 ${titleSize}px "Amiri", "${style.fontFamily}", serif`;
    ctx.fillStyle = metaColor;
    ctx.shadowColor = metaIsDark ? 'rgba(255,255,255,0.75)' : 'rgba(0, 0, 0, 0.92)';
    ctx.shadowBlur = Math.round(22 * scaleFactor);
    ctx.fillText(hadithSlide.text, centerX, centerY - titleSize * 0.08);

    // Clean subtitle: hadith title below the bottom gold ornament
    if (hadithSlide.hadithTitle) {
      ctx.font = `500 ${subtitleSize}px "Cairo", sans-serif`;
      ctx.fillStyle = style.textColor || '#F4F1EA';
      ctx.shadowColor = mainIsDark ? 'rgba(255,255,255,0.72)' : 'rgba(0, 0, 0, 0.88)';
      ctx.shadowBlur = 10;
      const subLines = wrapTextLines(ctx, hadithSlide.hadithTitle, width * 0.72).slice(0, 2);
      const subY0 = bottomLineY + subtitleSize * 1.65;
      for (let i = 0; i < subLines.length; i++) {
        ctx.fillText(subLines[i], centerX, subY0 + i * Math.round(subtitleSize * 1.45));
      }
    }

    ctx.restore();
    drawStudioOverlays({
      ctx,
      width,
      height,
      timeMs,
      durationMs,
      mode,
      verse,
      hadithSlide,
      reciterName,
      overlays: style.overlays,
      overlayImages,
    });
    ctx.restore();
    return;
  }

  // 4. Primary Arabic Verse / Hadith Text
  const mainText =
    mode === 'quran'
      ? verse?.text || 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ'
      : hadithSlide?.text || 'اختر حديثاً من المكتبة للبدء';

  const scaleFactor = Math.min(width, height) / 1080;
  const computedFontSize = Math.round(style.fontSize * scaleFactor * 1.18);
  const lineHeight = Math.round(computedFontSize * 1.72);
  const maxTextWidth = width * 0.84;

  ctx.save();
  ctx.direction = 'rtl';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `400 ${computedFontSize}px "${style.fontFamily}", "Amiri", serif`;

  const lines = wrapTextLines(ctx, mainText, maxTextWidth);

  // Translation or Narrator subline
  let subLines: string[] = [];
  const subFontSize = Math.max(18, Math.round(computedFontSize * 0.44));
  const subLineHeight = Math.round(subFontSize * 1.5);

  if (mode === 'quran' && style.showTranslation && verse?.translation) {
    ctx.font = `400 ${subFontSize}px "Cairo", sans-serif`;
    subLines = wrapTextLines(ctx, verse.translation, width * 0.78);
  } else if (mode === 'hadith' && hadithSlide) {
    ctx.font = `500 ${subFontSize}px "Cairo", sans-serif`;
    subLines = [`رواه ${hadithSlide.narrator} · ${hadithSlide.grade}`];
  }

  // Restore primary font for drawing
  ctx.font = `400 ${computedFontSize}px "${style.fontFamily}", "Amiri", serif`;

  const totalMainHeight = lines.length * lineHeight;
  const totalSubHeight = subLines.length > 0 ? subLines.length * subLineHeight + subFontSize * 0.9 : 0;
  const totalBlockHeight = totalMainHeight + totalSubHeight;

  let startY = height / 2 - totalBlockHeight / 2 + lineHeight / 2;
  if (style.position === 'top') {
    startY = height * 0.16 + lineHeight / 2;
  } else if (style.position === 'bottom') {
    startY = height * 0.84 - totalBlockHeight + lineHeight / 2;
  }

  // Draw main Arabic lines
  for (let i = 0; i < lines.length; i++) {
    const y = startY + i * lineHeight;
    if (style.shadowEnabled) {
      ctx.shadowColor = mainIsDark ? 'rgba(255, 255, 255, 0.75)' : 'rgba(0, 0, 0, 0.92)';
      ctx.shadowBlur = Math.round(16 * scaleFactor);
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = Math.round(2 * scaleFactor);
    } else {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    }

    if (style.strokeEnabled) {
      ctx.lineWidth = Math.max(2, Math.round(3.5 * scaleFactor));
      ctx.strokeStyle = mainIsDark ? 'rgba(255, 255, 255, 0.9)' : 'rgba(8, 10, 9, 0.88)';
      ctx.lineJoin = 'round';
      ctx.strokeText(lines[i], width / 2, y);
    }

    ctx.fillStyle = style.textColor;
    ctx.fillText(lines[i], width / 2, y);
  }

  // Draw Ayah decorative number badge inline below Quran verse or Translation
  if (mode === 'quran' && verse) {
    const ayahBadgeY = startY + lines.length * lineHeight - lineHeight * 0.12;
    const badgeFontSize = Math.max(16, Math.round(computedFontSize * 0.42));
    ctx.save();
    ctx.shadowColor = metaIsDark ? 'rgba(255,255,255,0.7)' : 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = metaColor;
    ctx.font = `600 ${badgeFontSize}px "Amiri", serif`;
    ctx.fillText(`﴿ ${verse.numberInSurah} ﴾`, width / 2, ayahBadgeY);
    ctx.restore();
  }

  // Draw multi-language translation or Hadith narrator attribution
  if (subLines.length > 0) {
    const transIsDark = isDarkColor(transColor);
    ctx.save();
    ctx.direction = mode === 'quran' ? translationDir : 'rtl';
    ctx.font = `500 ${subFontSize}px "Cairo", sans-serif`;
    ctx.fillStyle = transColor;
    ctx.shadowColor = transIsDark ? 'rgba(255, 255, 255, 0.72)' : 'rgba(0, 0, 0, 0.88)';
    ctx.shadowBlur = 8;

    const subOffset = mode === 'quran' ? lineHeight * 0.55 : lineHeight * 0.35;
    const subStartY = startY + lines.length * lineHeight + subOffset;
    for (let i = 0; i < subLines.length; i++) {
      ctx.fillText(subLines[i], width / 2, subStartY + i * subLineHeight);
    }
    ctx.restore();
  }

  ctx.restore();
  drawStudioOverlays({
    ctx,
    width,
    height,
    timeMs,
    durationMs,
    mode,
    verse,
    hadithSlide,
    reciterName,
    overlays: style.overlays,
    overlayImages,
  });
  ctx.restore();
}
