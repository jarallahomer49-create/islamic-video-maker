import type {
  NativeExportFileInfo,
  NativeExportJobStatus,
  NativeExportJobState,
  NativeQuranExportRequest,
} from '../types/export.ts';

/**
 * Cloud render driver: the Vercel API forwards a visitor's export request to a GitHub Actions
 * workflow in the user's own repository. The workflow renders the (long) video on ubuntu-latest
 * with the native FFmpeg engine, publishes the result as a temporary GitHub Release asset and the
 * frontend polls this module for progress. All credentials are read from environment variables /
 * GitHub Secrets — never hard-coded.
 */

const GH_API = 'https://api.github.com';
// GitHub rejects workflow_dispatch bodies above 64 KB, so keep a safety margin.
const MAX_DISPATCH_BYTES = 58_000;

export interface RemoteRenderConfig {
  repo: string;
  workflow: string;
  ref?: string;
  token: string;
}

interface GhRun {
  id: number;
  name?: string;
  display_title?: string;
  status?: string;
  conclusion?: string | null;
  created_at?: string;
}

interface GhStep {
  name?: string;
  status?: string;
  conclusion?: string | null;
}

interface GhReleaseAsset {
  name: string;
  browser_download_url: string;
  size: number;
}

interface ManifestFile {
  index: number;
  filename: string;
  label: string;
  durationMs: number;
  sizeBytes: number;
  assetName: string;
}

function trimmedEnv(...names: string[]): string {
  for (const name of names) {
    const value = (process.env[name] || '').trim();
    if (value) return value;
  }
  return '';
}

export function getRemoteRenderConfig(): RemoteRenderConfig | null {
  const repo = trimmedEnv('GH_REPO', 'GITHUB_REPOSITORY');
  const token = trimmedEnv('GH_TOKEN', 'GITHUB_TOKEN');
  if (!repo || !token) return null;
  return {
    repo,
    workflow: trimmedEnv('GH_WORKFLOW_FILE') || 'render-quran.yml',
    ref: trimmedEnv('GH_REF') || undefined,
    token,
  };
}

export function isRemoteRenderConfigured(): boolean {
  return getRemoteRenderConfig() !== null;
}

export function remoteRunName(jobId: string): string {
  return `quran-${jobId}`;
}

export function remoteReleaseTag(jobId: string): string {
  return `render-${jobId}`;
}

function ghHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
    'User-Agent': 'mishkat-quran-exporter',
  };
}

let cachedDefaultBranch: { repo: string; branch: string } | null = null;

/** The dispatch API needs an explicit git ref; fall back to the repo's default branch. */
async function resolveRef(cfg: RemoteRenderConfig): Promise<string> {
  if (cfg.ref) return cfg.ref;
  if (cachedDefaultBranch && cachedDefaultBranch.repo === cfg.repo) return cachedDefaultBranch.branch;
  try {
    const res = await fetch(`${GH_API}/repos/${cfg.repo}`, { headers: ghHeaders(cfg.token) });
    if (res.ok) {
      const data = (await res.json()) as { default_branch?: string };
      if (data.default_branch) {
        cachedDefaultBranch = { repo: cfg.repo, branch: data.default_branch };
        return data.default_branch;
      }
    }
  } catch {
    // fall through to the conventional default
  }
  return 'main';
}

/**
 * Shrinks the request until it fits inside GitHub's dispatch body limit. Only the background
 * list is trimmed (it auto-rotates anyway), keeping every other user setting intact.
 */
function buildDispatchBody(
  request: NativeQuranExportRequest,
  jobId: string,
  ref: string
): string {
  let backgrounds = request.backgrounds;
  for (;;) {
    const candidate: NativeQuranExportRequest = { ...request, backgrounds };
    const body = JSON.stringify({ ref, inputs: { jobId, request: JSON.stringify(candidate) } });
    if (Buffer.byteLength(body, 'utf8') <= MAX_DISPATCH_BYTES || backgrounds.length <= 1) {
      return body;
    }
    backgrounds = backgrounds.slice(0, Math.max(1, Math.floor(backgrounds.length / 2)));
  }
}

export async function dispatchRemoteRender(
  request: NativeQuranExportRequest,
  jobId: string
): Promise<void> {
  const cfg = getRemoteRenderConfig();
  if (!cfg) throw new Error('REMOTE_NOT_CONFIGURED');
  const ref = await resolveRef(cfg);
  const body = buildDispatchBody(request, jobId, ref);
  const res = await fetch(
    `${GH_API}/repos/${cfg.repo}/actions/workflows/${encodeURIComponent(cfg.workflow)}/dispatches`,
    { method: 'POST', headers: ghHeaders(cfg.token), body }
  );
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`REMOTE_DISPATCH_FAILED_${res.status}:${detail.slice(0, 200)}`);
  }
}

async function findRun(cfg: RemoteRenderConfig, jobId: string): Promise<GhRun | null> {
  const wanted = remoteRunName(jobId);
  const res = await fetch(
    `${GH_API}/repos/${cfg.repo}/actions/workflows/${encodeURIComponent(cfg.workflow)}/runs?per_page=50`,
    { headers: ghHeaders(cfg.token) }
  );
  if (!res.ok) return null;
  const data = (await res.json()) as { workflow_runs?: GhRun[] };
  const runs = data.workflow_runs || [];
  return runs.find((r) => r.display_title === wanted || r.name === wanted) || null;
}

async function loadRunSteps(cfg: RemoteRenderConfig, runId: number): Promise<GhStep[]> {
  const res = await fetch(`${GH_API}/repos/${cfg.repo}/actions/runs/${runId}/jobs`, {
    headers: ghHeaders(cfg.token),
  });
  if (!res.ok) return [];
  const data = (await res.json()) as { jobs?: Array<{ steps?: GhStep[] }> };
  for (const job of data.jobs || []) {
    if (job.steps && job.steps.length > 0) return job.steps;
  }
  return [];
}

// Percent reported once each workflow step has finished. The long "Render video" step only
// reports its start here; the client gently interpolates the bar in between.
const STEP_ANCHORS: Record<string, number> = {
  'Checkout code': 6,
  'Setup Node.js': 9,
  'Install dependencies': 14,
  'Render video': 88,
  'Publish release': 90,
  'Upload video files': 95,
  'Upload manifest': 98,
};

function progressFromSteps(steps: GhStep[]): { percent: number; stage: NativeExportJobState } {
  let percent = 3;
  let stage: NativeExportJobState = 'preparing';
  let renderStarted = false;
  let packagingStarted = false;

  for (const step of steps) {
    const name = step.name || '';
    const anchor = STEP_ANCHORS[name];
    if (step.status === 'completed') {
      if (anchor !== undefined) percent = Math.max(percent, anchor);
      if (name === 'Render video') renderStarted = true;
      if (name === 'Publish release' || name === 'Upload video files' || name === 'Upload manifest') {
        packagingStarted = true;
      }
      continue;
    }
    if (step.status !== 'in_progress') continue;
    if (name === 'Render video') {
      renderStarted = true;
      percent = Math.max(percent, 16);
    } else if (name === 'Publish release' || name === 'Upload video files' || name === 'Upload manifest') {
      packagingStarted = true;
      percent = Math.max(percent, 90);
    } else if (anchor !== undefined) {
      percent = Math.max(percent, Math.max(3, anchor - 4));
    } else {
      percent = Math.max(percent, 5);
    }
  }

  if (packagingStarted) stage = 'muxing';
  else if (renderStarted) stage = 'rendering';
  return { percent, stage };
}

async function loadReleaseFiles(
  cfg: RemoteRenderConfig,
  jobId: string
): Promise<NativeExportFileInfo[]> {
  const tag = encodeURIComponent(remoteReleaseTag(jobId));
  const res = await fetch(`${GH_API}/repos/${cfg.repo}/releases/tags/${tag}`, {
    headers: ghHeaders(cfg.token),
  });
  if (!res.ok) return [];
  const release = (await res.json()) as { assets?: GhReleaseAsset[] };
  const assets = release.assets || [];
  const byName = new Map(assets.map((a) => [a.name, a]));
  const manifestAsset = byName.get('manifest.json');
  if (!manifestAsset) return [];

  const manifestRes = await fetch(manifestAsset.browser_download_url, {
    headers: { 'User-Agent': 'mishkat-quran-exporter' },
  });
  if (!manifestRes.ok) return [];
  const manifest = (await manifestRes.json()) as { files?: ManifestFile[] };

  const files: NativeExportFileInfo[] = [];
  for (const entry of manifest.files || []) {
    const asset = byName.get(entry.assetName);
    const downloadUrl =
      asset?.browser_download_url ||
      `https://github.com/${cfg.repo}/releases/download/${remoteReleaseTag(jobId)}/${entry.assetName}`;
    files.push({
      index: entry.index,
      filename: entry.filename,
      label: entry.label,
      durationMs: entry.durationMs || 0,
      sizeBytes: asset?.size ?? entry.sizeBytes ?? 0,
      downloadUrl,
    });
  }
  return files;
}

function baseStatus(jobId: string, startedAt: number): NativeExportJobStatus {
  return {
    id: jobId,
    status: 'preparing',
    percent: 2,
    message: 'جاري تجهيز مهمة التصدير السحابية...',
    etaSeconds: null,
    totalParts: 0,
    currentPart: 0,
    totalFiles: 0,
    completedFiles: [],
    startedAt,
  };
}

export async function getRemoteRenderStatus(jobId: string): Promise<NativeExportJobStatus> {
  const now = Date.now();
  const cfg = getRemoteRenderConfig();
  if (!cfg) {
    const message = 'محرك التصدير السحابي غير مهيأ على هذا الخادم.';
    return { ...baseStatus(jobId, now), status: 'error', percent: 0, message, error: message };
  }

  const run = await findRun(cfg, jobId);
  if (!run) {
    return {
      ...baseStatus(jobId, now),
      percent: 3,
      message: 'في انتظار تشغيل سيرفر التصدير السحابي...',
    };
  }
  const startedAt = run.created_at ? Date.parse(run.created_at) || now : now;

  if (run.status === 'completed') {
    if (run.conclusion === 'success') {
      const files = await loadReleaseFiles(cfg, jobId);
      if (files.length === 0) {
        const message = 'انتهى التصدير دون إنتاج ملف. أعد المحاولة.';
        return { ...baseStatus(jobId, startedAt), status: 'error', percent: 0, message, error: message };
      }
      return {
        ...baseStatus(jobId, startedAt),
        status: 'completed',
        percent: 100,
        message:
          files.length > 1
            ? `اكتمل التصدير: ${files.length} ملف MP4 جاهز للتحميل.`
            : 'اكتمل إنشاء الفيديو بنجاح! جاهز للتحميل بصيغة MP4.',
        etaSeconds: 0,
        totalParts: files.length,
        currentPart: files.length,
        totalFiles: files.length,
        completedFiles: files,
        finishedAt: Date.now(),
      };
    }
    if (run.conclusion === 'cancelled') {
      return {
        ...baseStatus(jobId, startedAt),
        status: 'cancelled',
        percent: 0,
        message: 'تم إلغاء عملية التصدير',
        etaSeconds: null,
        finishedAt: Date.now(),
      };
    }
    const message = 'تعذر إكمال عملية التصدير على السيرفر. أعد المحاولة.';
    return {
      ...baseStatus(jobId, startedAt),
      status: 'error',
      percent: 0,
      message,
      error: message,
      finishedAt: Date.now(),
    };
  }

  if (run.status === 'queued' || run.status === 'requested' || run.status === 'waiting' || run.status === 'pending') {
    return {
      ...baseStatus(jobId, startedAt),
      percent: 5,
      message: 'سيرفر التصدير في قائمة الانتظار...',
    };
  }

  const steps = await loadRunSteps(cfg, run.id);
  const { percent, stage } = progressFromSteps(steps);
  return {
    ...baseStatus(jobId, startedAt),
    status: stage,
    percent,
    message:
      stage === 'muxing'
        ? 'جاري تجهيز الملفات النهائية ورفعها...'
        : stage === 'rendering'
        ? 'جاري إنشاء الفيديو على سيرفر GitHub Actions...'
        : 'جاري تجهيز سيرفر التصدير...',
    currentPart: stage === 'rendering' ? 1 : 0,
  };
}

export async function cancelRemoteRender(jobId: string): Promise<boolean> {
  const cfg = getRemoteRenderConfig();
  if (!cfg) return false;
  const run = await findRun(cfg, jobId);
  if (!run) return false;
  try {
    const res = await fetch(`${GH_API}/repos/${cfg.repo}/actions/runs/${run.id}/cancel`, {
      method: 'POST',
      headers: ghHeaders(cfg.token),
    });
    return res.ok || res.status === 202;
  } catch {
    return false;
  }
}
