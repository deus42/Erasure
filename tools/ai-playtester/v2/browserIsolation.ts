import { execFile } from 'node:child_process';
import { access, mkdir, mkdtemp, rename, rm } from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';
import type { BrowserTarget } from './browser.ts';
import { repoRoot } from './paths.ts';

const execFileAsync = promisify(execFile);

/** Preserve the pinned browser bytes, but give native app-path targeting its own bundle. */
export const prepareIsolatedBrowserTarget = async (executablePath: string): Promise<BrowserTarget> => {
  const bundleEnd = executablePath.indexOf('.app/');
  if (!path.isAbsolute(executablePath) || bundleEnd < 0) {
    throw new Error('Native browser isolation requires an absolute macOS app bundle path.');
  }
  const sourceBundle = executablePath.slice(0, bundleEnd + 4);
  const build = path.basename(path.dirname(path.dirname(sourceBundle)));
  const directory = path.join(repoRoot, 'output', 'ai-gamer-browser', build);
  const bundle = path.join(directory, path.basename(sourceBundle));
  await mkdir(directory, { recursive: true });
  let exists = false;
  try { await access(bundle); exists = true; } catch { /* First run provisions its own copy. */ }
  if (!exists) {
    const staging = await mkdtemp(path.join(directory, '.stage-'));
    const stagedBundle = path.join(staging, path.basename(sourceBundle));
    try {
      await execFileAsync('/usr/bin/ditto', [sourceBundle, stagedBundle]);
      await execFileAsync('/usr/bin/diff', ['-qr', sourceBundle, stagedBundle]);
      try { await rename(stagedBundle, bundle); } catch (error) {
        // A concurrent gate may have published the same immutable bundle first.
        if (!['EEXIST', 'ENOTEMPTY'].includes((error as NodeJS.ErrnoException).code ?? '')) throw error;
      }
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  }
  // Fail closed on a stale or modified copy instead of launching a different browser build.
  await execFileAsync('/usr/bin/diff', ['-qr', sourceBundle, bundle]);
  return {
    app: bundle as `/${string}.app`,
    executablePath: path.join(bundle, path.relative(sourceBundle, executablePath)),
  };
};
