import type { BgLoopMode, MediaAsset, VideoStyleSettings } from './studio';

export interface NativeQuranExportSelection {
  mode: 'single' | 'custom' | 'multi' | 'full-mushaf';
  surahStart: number;
  surahEnd: number;
  fromAyah: number;
  toAyah: number;
  queue: Array<{ surahNumber: number; fromAyah: number; toAyah: number }>;
  repeatMode: 'count' | 'duration';
  repeatCount: number;
  targetMinutes: number;
}

export interface NativeQuranExportRequest {
  quality: '1080p' | '720p';
  layout: 'separate' | 'grouped' | 'single';
  style: VideoStyleSettings;
  reciterId: string;
  reciterName?: string;
  selection: NativeQuranExportSelection;
  backgrounds: MediaAsset[];
  bgLoopMode: BgLoopMode;
}

export interface NativeExportFileInfo {
  index: number;
  filename: string;
  label: string;
  durationMs: number;
  sizeBytes: number;
  downloadUrl: string;
}

export type NativeExportJobState =
  | 'preparing'
  | 'rendering'
  | 'muxing'
  | 'completed'
  | 'error'
  | 'cancelled';

export interface NativeExportJobStatus {
  id: string;
  status: NativeExportJobState;
  percent: number;
  message: string;
  etaSeconds: number | null;
  totalParts: number;
  currentPart: number;
  currentPartLabel?: string;
  totalFiles: number;
  completedFiles: NativeExportFileInfo[];
  error?: string;
  framesDone?: number;
  framesTotal?: number;
  blocksDone?: number;
  blocksTotal?: number;
  startedAt: number;
  finishedAt?: number;
}

export interface NativeExportCapabilities {
  native: boolean;
  ffmpeg?: string;
  canvas?: boolean;
  maxSingleDurationMs?: number;
  reason?: string;
  /**
   * True when long exports can be offloaded to a background GitHub Actions runner
   * (used on serverless hosts such as Vercel where an in-memory job cannot survive).
   */
  remote?: boolean;
}
