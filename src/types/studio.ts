export type StudioMode = 'quran' | 'hadith';

export type AspectRatio = '9:16' | '16:9' | '1:1' | '4:5' | '4:3' | '3:4' | '21:9' | '2:3';

export type TextPosition = 'top' | 'center' | 'bottom';

export type BgLoopMode = 'auto-rotate' | 'full-continuous' | 'auto-extend' | 'single-hold';

export type QuranSelectionMode = 'single' | 'custom' | 'multi' | 'full-mushaf';

export type QuranRepeatMode = 'count' | 'duration';

export interface QuranQueueItem {
  id: string;
  surahNumber: number;
  fromAyah: number;
  toAyah: number;
}

export type QuranFontId =
  | 'Amiri Quran'
  | 'Amiri'
  | 'Scheherazade New'
  | 'Reem Kufi'
  | 'Aref Ruqaa';

export type HadithFontId = 'Cairo' | 'Tajawal' | 'Amiri' | 'Scheherazade New';

export type SpeechSpeed = 'slow' | 'medium' | 'fast';

export type AmbientSoundType = 'none' | 'rain' | 'wind';

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
}

export interface ReciterMeta {
  id: string;
  name: string;
  style: string;
  mp3QuranReadId: number;
  mp3QuranBaseUrl: string;
  islamicNetworkEdition?: string;
  everyAyahFolder?: string;
  quranComId?: number;
}

export interface QuranVerse {
  number: number; // global ayah number 1..6236
  numberInSurah: number;
  surahNumber: number;
  surahName: string;
  juz?: number;
  hizb?: number;
  numberOfAyahs?: number;
  text: string;
  translation?: string;
  audioUrl: string; // direct playable URL (either continuous surah or ayah fallback)
  surahAudioUrl?: string; // continuous genuine surah MP3 for zero-gap playback
  surahStartMs?: number; // exact start offset inside surahAudioUrl (ms)
  surahEndMs?: number; // exact end offset inside surahAudioUrl (ms)
  fallbackAudioUrl?: string;
  durationMs: number;
  startMs: number;
  endMs: number;
}

export interface MediaAsset {
  id: string;
  type: 'video' | 'image';
  category: 'nature' | 'rain' | 'ocean' | 'sky' | 'night' | 'clouds' | 'waterfall' | 'forest' | 'mountains' | 'desert';
  title: string;
  url: string;
  previewUrl: string;
  durationSec: number;
  source: 'pixabay' | 'studio' | 'procedural';
  aspectHint?: 'landscape' | 'portrait';
}

export type HadithBookId =
  | 'bukhari'
  | 'muslim'
  | 'tirmidhi'
  | 'abudawud'
  | 'nasai'
  | 'ibnmajah'
  | 'malik'
  | 'ahmad'
  | 'darimi'
  | 'riyad'
  | 'mishkat'
  | 'bulugh'
  | 'adab'
  | 'shamail'
  | 'nawawi40'
  | 'qudsi'
  | 'dehlawi'
  | 'hadeethenc';

export type HadithSeparatorStyle = 'intro' | 'simple' | 'numbered';

export interface HadithSeparatorOptions {
  enabled: boolean;
  style: HadithSeparatorStyle;
  includeFirst?: boolean;
}

export interface HadithItem {
  id: string;
  bookId: HadithBookId;
  bookName: string;
  number: string;
  title: string;
  text: string;
  narrator: string;
  grade: string;
  topics: string[];
}

export interface HadithSlide {
  id: string;
  kind?: 'hadith' | 'separator';
  separatorOrdinal?: number;
  hadithId: string;
  hadithTitle: string;
  bookName: string;
  narrator: string;
  grade: string;
  text: string;
  spokenText?: string;
  slideIndex: number;
  totalSlidesForHadith: number;
  durationMs: number;
  startMs: number;
  endMs: number;
  audioUrl?: string;
}

export interface MaleVoiceOption {
  id: string;
  name: string;
  dialect: string;
  description: string;
  edgeVoice: string; // Free-forever Arabic male Neural voice ID (e.g., ar-SA-HamedNeural)
  stylePrompt: string;
  pitchHz: number;
}

export interface VideoStyleSettings {
  fontFamily: string;
  fontSize: number;
  textColor: string;
  metaTextColor: string;
  translationColor: string;
  shadowEnabled: boolean;
  strokeEnabled: boolean;
  position: TextPosition;
  overlayDarkness: number; // 0 to 80
  showCornerMeta: boolean;
  showReciterName: boolean;
  showTranslation: boolean;
  translationLang: string;
  aspectRatio: AspectRatio;
  overlays?: StudioOverlaySetting[];
}

export type StudioOverlayPosition =
  | 'top'
  | 'bottom'
  | 'center'
  | 'top-left'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-right';

export type StudioOverlayPlatform = 'youtube' | 'tiktok' | 'instagram' | 'telegram' | 'none';

export interface StudioOverlaySetting {
  id: string;
  color: string;
  position: StudioOverlayPosition;
  size: number;
  opacity: number;
  text?: string;
  platform?: StudioOverlayPlatform;
  imageData?: string;
}

export interface ExportPartSummary {
  index: number;
  label: string;
  filename: string;
  savedToFolder?: boolean;
  downloadUrl?: string;
  sizeBytes?: number;
}

export interface ExportProgressState {
  status: 'idle' | 'preparing' | 'rendering' | 'muxing' | 'completed' | 'error' | 'cancelled';
  percent: number;
  currentChunk: number;
  totalChunks: number;
  etaSeconds: number | null;
  message: string;
  downloadUrl?: string;
  downloadFilename?: string;
  error?: string;
  totalParts?: number;
  currentPart?: number;
  currentPartLabel?: string;
  completedParts?: ExportPartSummary[];
  savedToFolder?: string | null;
}
