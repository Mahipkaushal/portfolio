/**
 * Windows-only build workaround, preloaded by `npm run build` via `node --import`.
 *
 * Problem: at the end of `astro build`, Astro deletes `dist/.prerender/` (and
 * then `dist/.prerender/.vite/manifest.json`) with `fs.promises.rm` and no
 * retries. On Windows, real-time antivirus scanning (Microsoft Defender)
 * briefly holds handles on freshly written files, so these deletes fail with
 * ENOTEMPTY / EPERM / EBUSY and the build exits non-zero even though every
 * page was generated. Measured locally: a retry ~100 ms later succeeds.
 *
 * Node's own `maxRetries` option only applies to recursive deletes, so this
 * wraps `fs.promises.rm` with a short retry loop for those transient codes.
 * No effect on other platforms (CI and production builds run on Linux).
 *
 * Remove when Astro retries these deletes itself.
 */
import fs from 'node:fs';

const TRANSIENT_CODES = new Set(['EBUSY', 'ENOTEMPTY', 'EPERM', 'EMFILE', 'ENFILE']);
const MAX_ATTEMPTS = 20;
const DELAY_MS = 100;

/** @param {unknown} error */
function isTransient(error) {
  return (
    error instanceof Error &&
    'code' in error &&
    typeof error.code === 'string' &&
    TRANSIENT_CODES.has(error.code)
  );
}

if (process.platform === 'win32') {
  const originalRm = fs.promises.rm;

  /** @type {typeof fs.promises.rm} */
  const rmWithRetries = async (path, options) => {
    for (let attempt = 1; ; attempt += 1) {
      try {
        await originalRm(path, options);
        return;
      } catch (error) {
        if (attempt >= MAX_ATTEMPTS || !isTransient(error)) throw error;
        await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
      }
    }
  };

  fs.promises.rm = rmWithRetries;
}
