import type { ExportPartSummary, ExportProgressState, MediaAsset } from '../types/studio';
import type { NativeExportJobStatus, NativeQuranExportRequest } from '../types/export';
import { calculateEtaSeconds } from './exportPlanner';

export interface RemoteExportRunOptions {
  request: NativeQuranExportRequest;
  expectedFileCount: number;
  isArabicUi: boolean;
  abortSignal: AbortSignal;
  onProgress: (state: ExportProgressState) => void;
}

const POLL_INTERVAL_MS = 5000;
const RENDER_CEILING = 88;
const PACKAGING_CEILING = 98;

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

function buildCompactRemoteRequest(request: NativeQuranExportRequest): NativeQuranExportRequest {
  const compactBackgrounds: MediaAsset[] = (request.backgrounds || [])
    .filter((bg) => {
      const u = bg.previewUrl || bg.url || '';
      return u && !u.startsWith('data:');
    })
    .slice(0, 60)
    .map((bg) => ({
      ...bg,
      title: '',
      previewUrl: bg.previewUrl && !bg.previewUrl.startsWith('data:') ? bg.previewUrl : bg.url,
    }));

  const safeSelection = request.selection
    ? {
        ...request.selection,
        queue: (request.selection.queue || []).slice(0, 114),
      }
    : request.selection;

  return {
    quality: request.quality,
    layout: request.layout,
    style: request.style,
    reciterId: request.reciterId,
    reciterName: request.reciterName,
    selection: safeSelection,
    backgrounds: compactBackgrounds,
    bgLoopMode: request.bgLoopMode,
  };
}

export async function runRemoteQuranExport(options: RemoteExportRunOptions): Promise<void> {
  const { request, expectedFileCount, isArabicUi, abortSignal, onProgress } = options;
  const startedAt = Date.now();
  let jobId: string | null = null;
  let displayedPercent = 3;
  const completedParts: ExportPartSummary[] = [];

  const emit = (
    status: ExportProgressState['status'],
    percent: number,
    message: string,
    extra: Partial<ExportProgressState> = {}
  ) => {
    const rawEta = extra.etaSeconds !== undefined
      ? extra.etaSeconds
      : calculateEtaSeconds(percent, Date.now() - startedAt);
    const safeEta = typeof rawEta === 'number' && Number.isFinite(rawEta) ? rawEta : null;

    onProgress({
      status,
      percent: Math.max(0, Math.min(100, Math.round(percent))),
      currentChunk: 0,
      totalChunks: 1,
      message,
      totalParts: expectedFileCount || 1,
      currentPart: 1,
      completedParts: completedParts.map((p) => ({ ...p })),
      savedToFolder: null,
      ...extra,
      etaSeconds: safeEta,
    });
  };

  const cancelRemote = async (id: string) => {
    try {
      await fetch(`/api/export/remote/${id}`, { method: 'DELETE', keepalive: true });
    } catch {
      // Best effort
    }
  };

  try {
    emit(
      'preparing',
      2,
      isArabicUi ? 'جاري إنشاء مهمة التصدير السحابية...' : 'Creating cloud export job...'
    );

    const compactRequest = buildCompactRemoteRequest(request);

    const createRes = await fetch('/api/export/remote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(compactRequest),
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
      throw new Error(errMessage || 'REMOTE_CREATE_FAILED');
    }
    const created = (await createRes.json()) as NativeExportJobStatus;
    jobId = created.id;

    for (;;) {
      if (abortSignal.aborted) {
        await cancelRemote(jobId);
        emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
        return;
      }
      await waitWithAbort(POLL_INTERVAL_MS, abortSignal);
      if (abortSignal.aborted) {
        await cancelRemote(jobId);
        emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
        return;
      }

      const statusRes = await fetch(`/api/export/remote/${jobId}`, { cache: 'no-store' });
      if (!statusRes.ok) throw new Error('STATUS_FAILED');
      const job = (await statusRes.json()) as NativeExportJobStatus;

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
        for (const file of job.completedFiles) {
          completedParts.push({
            index: file.index + 1,
            label: file.label,
            filename: file.filename,
            downloadUrl: file.downloadUrl,
            sizeBytes: file.sizeBytes,
          });
        }
        const last = job.completedFiles[job.completedFiles.length - 1];
        emit(
          'completed',
          100,
          job.message ||
            (isArabicUi
              ? 'اكتمل إنشاء الفيديو بنجاح! جاهز للتحميل بصيغة MP4.'
              : 'Export complete! Your MP4 is ready to download.'),
          {
            etaSeconds: 0,
            totalParts: Math.max(1, job.completedFiles.length),
            currentPart: Math.max(1, job.completedFiles.length),
            completedParts: completedParts.map((p) => ({ ...p })),
            downloadUrl: last?.downloadUrl,
            downloadFilename: last?.filename,
          }
        );
        return;
      }

      const ceiling = job.status === 'muxing' ? PACKAGING_CEILING : RENDER_CEILING;
      displayedPercent = Math.max(displayedPercent, job.percent);
      if (displayedPercent < ceiling) {
        displayedPercent = Math.min(ceiling, displayedPercent + Math.max(0.4, (ceiling - displayedPercent) * 0.05));
      }
      emit(
        job.status === 'muxing' ? 'muxing' : job.status === 'preparing' ? 'preparing' : 'rendering',
        displayedPercent,
        job.message,
        {
          totalParts: expectedFileCount || 1,
          currentPart: job.currentPart || 1,
          currentPartLabel: job.currentPartLabel,
          etaSeconds: job.etaSeconds ?? undefined,
        }
      );
      await sleep(0);
    }
  } catch (err) {
    if (abortSignal.aborted || (err instanceof Error && err.name === 'AbortError')) {
      if (jobId) await cancelRemote(jobId);
      emit('cancelled', 0, 'تم إلغاء عملية التصدير', { etaSeconds: null });
      return;
    }
    let message = 'تعذر إكمال عملية التصدير. أعد المحاولة.';
    if (err instanceof Error) {
      if (err.message === 'REMOTE_CREATE_FAILED' || err.message === 'STATUS_FAILED') {
        message = 'تعذر الاتصال بمحرك التصدير السحابي. تحقق من الاتصال ثم أعد المحاولة.';
      } else if (err.message && /[\u0600-\u06FF]/.test(err.message)) {
        message = err.message;
      }
    }
    emit('error', 0, message, { error: message, etaSeconds: null });
  }
}

