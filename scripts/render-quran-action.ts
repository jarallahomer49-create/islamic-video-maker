/**
 * Renders a Quran export inside a GitHub Actions runner (ubuntu-latest) and packages the result
 * for download. Invoked by `.github/workflows/render-quran.yml`.
 */
import fsp from 'fs/promises';
import os from 'os';
import path from 'path';
import {
  getQuranExportFile,
  getQuranExportJob,
  startQuranExportJob,
} from '../src/server/quranExporter.ts';
import type { NativeQuranExportRequest } from '../src/types/export.ts';

interface ManifestFile {
  index: number;
  filename: string;
  label: string;
  durationMs: number;
  sizeBytes: number;
  assetName: string;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function requireEnv(name: string): string {
  const value = (process.env[name] || '').trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

/**
 * Use clean ASCII asset names (quran-part-001.mp4) to avoid HTTP 404 errors on GitHub
 * release uploads caused by long URL-encoded Arabic filenames. The original Arabic
 * filename is preserved inside manifest.json for the visitor's download.
 */
function toAssetName(_filename: string, index: number): string {
  const padded = String(index + 1).padStart(3, '0');
  return `quran-part-${padded}.mp4`;
}

async function main(): Promise<void> {
  const jobId = requireEnv('JOB_ID');
  const request = JSON.parse(requireEnv('REQUEST')) as NativeQuranExportRequest;
  const repo = (process.env.GH_REPO || process.env.GITHUB_REPOSITORY || '').trim();
  const outDir = (process.env.RENDER_OUT_DIR || path.join(os.tmpdir(), 'quran-render-out')).trim();
  const workRoot = path.join(os.tmpdir(), 'mishkat-gh');
  await fsp.mkdir(outDir, { recursive: true });

  const job = await startQuranExportJob(request, { projectRoot: process.cwd(), workRoot });
  console.log(`[render] job ${job.id} started (${job.totalFiles || '?'} file(s) planned)`);

  let lastPercent = -1;
  for (;;) {
    await sleep(2000);
    const status = getQuranExportJob(job.id);
    if (!status) throw new Error('Export job disappeared before finishing.');
    if (status.percent !== lastPercent) {
      lastPercent = status.percent;
      console.log(`[render] ${status.percent}% — ${status.message}`);
    }
    if (status.status === 'completed') break;
    if (status.status === 'error') {
      throw new Error(status.error || status.message || 'Export failed.');
    }
    if (status.status === 'cancelled') throw new Error('Export cancelled.');
  }

  const finalStatus = getQuranExportJob(job.id);
  const totalFiles = finalStatus?.completedFiles.length ?? 0;
  if (totalFiles === 0) throw new Error('Export finished without producing any file.');

  const usedNames = new Set<string>();
  const files: ManifestFile[] = [];
  for (let i = 0; i < totalFiles; i++) {
    const file = getQuranExportFile(job.id, i);
    if (!file) throw new Error(`Missing rendered file #${i}.`);
    let assetName = toAssetName(file.info.filename, i);
    let dup = 2;
    while (usedNames.has(assetName)) {
      assetName = assetName.replace(/\.mp4$/i, `-${dup}.mp4`);
      dup += 1;
    }
    usedNames.add(assetName);
    const target = path.join(outDir, assetName);
    await fsp.copyFile(file.filePath, target);
    const stat = await fsp.stat(target);
    files.push({
      index: file.info.index,
      filename: file.info.filename,
      label: file.info.label,
      durationMs: file.info.durationMs,
      sizeBytes: stat.size,
      assetName,
    });
    console.log(`[render] prepared ${assetName} (${file.info.label})`);
  }

  const manifest = { jobId, repo, files };
  await fsp.writeFile(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
  console.log(`[render] done — ${files.length} file(s) written to ${outDir}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('[render] failed:', err);
    process.exit(1);
  });
