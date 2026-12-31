import type {
  ExportPartSummary,
  ExportProgressState,
} from '../types/studio';
import type {
  NativeExportCapabilities,
  NativeExportFileInfo,
  NativeExportJobStatus,
  NativeQuranExportRequest,
} from '../types/export';
import { calculateEtaSeconds } from './exportPlanner';

interface ExportWritableStream {
  write(data: Uint8Array | Blob | string): Promise<void>;
  close(): Promise<void>;
}

interface ExportFileHandle {
  createWritable(): Promise<ExportWritableStream>;
}

interface ExportDirectoryHandle {
  name: string;
  getFileHandle(name: string, options?: { create?: boolean }): Promise<ExportFileHandle>;
}

export interface NativeExportRunOptions {
  request: NativeQuranExportRequest;
  expectedFileCount: number;
  isArabicUi: boolean;
  abortSignal: AbortSignal;
  onProgress: (state: ExportProgressState) => void;
}

let capabilitiesPromise: Promise<NativeExportCapabilities> | null = null;

export function fetchNativeExportCapabilities(): Promise<NativeExportCapabilities> {
  if (!capabilitiesPromise) {
    capabilitiesPromise = fetch('/api/export/capabilities')
      .then(async (res) => {
        if (!res.ok) return { native: false } as NativeExportCapabilities;
        return (await res.json()) as NativeExportCapabilities;
      })
      .catch(() => ({ native: false }) as NativeExportCapabilities);
  }
  return capabilitiesPromise;
}

export function resetNativeCapabilitiesCache(): void {
  capabilitiesPromise = null;
}

async function pickExportDirectory(): Promise<ExportDirectoryHandle | null> {
  const picker = (
    window as unknown as {
      showDirectoryPicker?: (options?: { mode?: 'readwrite' }) => Promise<ExportDirectoryHandle>;
    }
  ).showDirectoryPicker;
  if (typeof picker !== 'function') return null;
  try {
    return await picker({ mode: 'readwrite' });
  } catch {
    // Unsupported inside cross-origin frames or dismissed by the user — fall back to downloads
    return null;
  }
}

function triggerBrowserDownload(url: string, filename: string): void {
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function waitWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve();
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

async function streamFileIntoDirectory(
  url: string,
  filename: string,
  directory: ExportDirectoryHandle,
  signal: AbortSignal
): Promise<void> {
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error('DOWNLOAD_FAILED');
  const handle = await directory.getFileHandle(filename, { create: true });
  const writable = await handle.createWritable();
  try {
    if (res.body) {
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) await writable.write(value);
      }
    } else {
      await writable.write(new Uint8Array(await res.arrayBuffer()));
    }
    await writable.close();
  } catch (err) {
    try {
      await writable.close();
    } catch {
      // ignore secondary failure
    }
    throw err;
  }
}

function formatProgressFromJob(
  job: NativeExportJobStatus,
  startedAt: number,
  completedParts: ExportPartSummary[],
  savedToFolder: string | null,
  expectedFileCount: number
): ExportProgressState {
  const totalParts = Math.max(1, job.totalFiles || expectedFileCount || 1);
  const status: ExportProgressState['status'] =
    job.status === 'muxing'
      ? 'muxing'
      : job.status === 'preparing'
      ? 'preparing'
      : 'rendering';
  const latest = job.completedFiles[job.completedFiles.length - 1];
  const totalChunks = Math.max(1, job.blocksTotal ?? 1);
  return {
    status,
    percent: Math.max(1, Math.min(99, job.percent)),
    currentChunk: Math.min(totalChunks, Math.max(1, job.blocksDone ?? 0)),
    totalChunks,
    etaSeconds: job.etaSeconds ?? calculateEtaSeconds(job.percent, Date.now() - startedAt),
    message: job.message,
    totalParts,
    currentPart: job.currentPart || 1,
    currentPartLabel: job.currentPartLabel,
    completedParts: completedParts.map((p) => ({ ...p })),
    savedToFolder,
    downloadUrl: latest?.downloadUrl,
    downloadFilename: latest?.filename,
  };
}

/**
 * Runs a server-side Quran export: the server renders frames, encodes with native ffmpeg,
 * merges the selected layout (including a single complete Mushaf MP4) and serves the files.
 */
export async function runNativeQuranExport(options: NativeExportRunOptions): Promise<void> {
  const { request, expectedFileCount, abortSignal, onProgress } = options;
  const startedAt = Date.now();
  const completedParts: ExportPartSummary[] = [];
  let savedToFolder: string | null = null;
  let latestDownloadUrl: string | undefined;
  let latestDownloadFilename: string | undefined;
  let jobId: string | null = null;

  const emit = (
    status: ExportProgressState['status'],
    percent: number,
    message: string,
    extra: Partial<ExportProgressState> = {}
  ) => {
    onProgress({
      status,
      percent: Math.max(0, Math.min(100, Math.round(percent))),
      currentChunk: 0,
      totalChunks: 1,
      etaSeconds: calculateEtaSeconds(percent, Date.now() - startedAt),
      message,
      totalParts: expectedFileCount || 1,
      currentPart: 1,
      completedParts: completedParts.map((p) => ({ ...p })),
      savedToFolder,
      downloadUrl: latestDownloadUrl,
      downloadFilename: latestDownloadFilename,
      ...extra,
    });
  };

  const cancelRemote = async (id: string) => {
    try {
      await fetch(`/api/export/quran/${id}`, { method: 'DELETE', keepalive: true });
    } catch {
      // Best effort
    }
  };

  try {
    emit('preparing', 2, options.isArabicUi ? 'جاري إنشاء مهمة التصدير...' : 'Creating export job...');

    const createRes = await fetch('/api/export/quran', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal: abortSignal,
    });
    if (!createRes.ok) {
      let errMessage = '';
      try {
        const data = (await createRes.json()) as { error?: string };
        errMessage = data.error || '';
      } catch {
        // ignore body parse errors
      }
      throw new Error(errMessage || 'JOB_CREATE_FAILED');
    }
    const created = (await createRes.json()) as NativeExportJobStatus;
    jobId = created.id;

    // Ask for a destination folder before any long await so the click still counts as a user gesture.
    let directory: ExportDirectoryHandle | null = null;
    if (expectedFileCount > 1) {
      directory = await pickExportDirectory();
      savedToFolder = directory ? directory.name : null;
    }

    let finalJob: NativeExportJobStatus = created;
    let lastEtaTick = 0;
    for (;;) {
      if (abortSignal.aborted) {
        await cancelRemote(jobId);
        emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
        return;
      }
      await waitWithAbort(600, abortSignal);
      if (abortSignal.aborted) {
        await cancelRemote(jobId);
        emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
        return;
      }

      const statusRes = await fetch(`/api/export/quran/${jobId}`, { cache: 'no-store' });
      if (statusRes.status === 404) {
        throw new Error('JOB_EXPIRED');
      }
      if (!statusRes.ok) {
        throw new Error('STATUS_FAILED');
      }
      const job = (await statusRes.json()) as NativeExportJobStatus;

      // Mirror server-side file completions into the UI list
      for (const file of job.completedFiles) {
        if (!completedParts.some((p) => p.index === file.index + 1)) {
          completedParts.push({
            index: file.index + 1,
            label: file.label,
            filename: file.filename,
            downloadUrl: file.downloadUrl,
          });
        }
      }
      const latest = job.completedFiles[job.completedFiles.length - 1];
      if (latest) {
        latestDownloadUrl = latest.downloadUrl;
        latestDownloadFilename = latest.filename;
      }

      if (job.status === 'error') {
        const message = job.error || job.message || 'تعذر إكمال عملية التصدير. أعد المحاولة.';
        emit('error', 0, message, { error: message, etaSeconds: null });
        return;
      }
      if (job.status === 'cancelled') {
        emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
        return;
      }
      if (job.status === 'completed') {
        finalJob = job;
        break;
      }

      const now = Date.now();
      if (now - lastEtaTick >= 400) {
        lastEtaTick = now;
        onProgress(
          formatProgressFromJob(job, startedAt, completedParts, savedToFolder, expectedFileCount)
        );
      }
    }

    const files: NativeExportFileInfo[] = finalJob.completedFiles;

    // Stream completed files into the chosen folder, or trigger downloads one by one.
    let directoryFailed = false;
    if (directory) {
      const dir = directory;
      for (let i = 0; i < files.length; i++) {
        if (abortSignal.aborted) {
          emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
          return;
        }
        const file = files[i];
        emit('muxing', 90 + Math.round((8 * i) / Math.max(1, files.length)), options.isArabicUi
          ? `جاري حفظ الملف في المجلد (${i + 1}/${files.length}) — ${file.filename}`
          : `Saving file to folder (${i + 1}/${files.length})...`);
        try {
          await streamFileIntoDirectory(file.downloadUrl, file.filename, dir, abortSignal);
          const entry = completedParts.find((p) => p.index === file.index + 1);
          if (entry) entry.savedToFolder = true;
        } catch {
          directoryFailed = true;
          directory = null;
          savedToFolder = null;
          break;
        }
        await sleep(10);
      }
    }

    if (!directory && files.length > 1) {
      // Auto-download every file sequentially (browser may ask once to allow multiple downloads).
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        triggerBrowserDownload(file.downloadUrl, file.filename);
        await sleep(450);
      }
    }

    const last = files[files.length - 1];
    latestDownloadUrl = last?.downloadUrl;
    latestDownloadFilename = last?.filename;

    const savedCount = completedParts.filter((p) => p.savedToFolder).length;
    const doneMessage =
      files.length > 1
        ? savedCount > 0
          ? `اكتمل التصدير: تم حفظ ${savedCount} ملف MP4 في المجلد «${savedToFolder}».`
          : directoryFailed
          ? `اكتمل التصدير: ${files.length} ملف MP4 جاهز — تم تنزيل كل ملف عند اكتماله.`
          : `اكتمل التصدير: ${files.length} ملف MP4 جاهز — تم تنزيل كل ملف عند اكتماله.`
        : 'اكتمل إنشاء الفيديو بنجاح! جاهز للتحميل بصيغة MP4.';

    onProgress({
      status: 'completed',
      percent: 100,
      currentChunk: finalJob.blocksDone ?? 0,
      totalChunks: Math.max(1, finalJob.blocksTotal ?? 1),
      etaSeconds: 0,
      message: doneMessage,
      totalParts: Math.max(1, files.length),
      currentPart: Math.max(1, files.length),
      completedParts: completedParts.map((p) => ({ ...p })),
      savedToFolder,
      downloadUrl: latestDownloadUrl,
      downloadFilename: latestDownloadFilename,
    });
  } catch (err) {
    if (abortSignal.aborted || (err instanceof Error && err.name === 'AbortError')) {
      if (jobId) await cancelRemote(jobId);
      emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
      return;
    }
    let message = 'تعذر إكمال عملية التصدير. أعد المحاولة.';
    if (err instanceof Error) {
      if (err.message === 'JOB_EXPIRED') message = 'انتهت صلاحية مهمة التصدير. أعد المحاولة.';
      else if (err.message === 'JOB_CREATE_FAILED' || err.message === 'STATUS_FAILED') {
        message = 'تعذر الاتصال بمحرك التصدير. تحقق من الاتصال ثم أعد المحاولة.';
      } else if (err.message && /[\u0600-\u06FF]/.test(err.message)) {
        message = err.message;
      }
    }
    emit('error', 0, message, { error: message, etaSeconds: null });
  }
}
