/**
 * Sanity-checks the production build in dist/ before it is published.
 *
 * - dist/index.html exists.
 * - Self-hosted font files were emitted. Astro only warns when a font cannot
 *   be resolved, so this turns a silent regression into a failure.
 * - Every root-relative href, src, and CSS url() in the HTML and CSS output
 *   resolves to a file in dist/. Catches broken internal links and missing assets.
 * - No page was built from fixture content (`<meta name="content-source"
 *   content="fixtures">`), so sample data can never be deployed.
 *
 * Run with: npm run verify:dist (after npm run build)
 *
 * Options (for checking fixture builds used by tests, never for deployment):
 *   node scripts/verify-build-output.ts [outDir] [--allow-fixtures]
 */
import { existsSync, statSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const allowFixtures = args.includes('--allow-fixtures');
const outDirArg = args.find((arg) => !arg.startsWith('--'));
const PROJECT_ROOT = fileURLToPath(new URL('../', import.meta.url));
const DIST = resolve(PROJECT_ROOT, outDirArg ?? 'dist') + sep;
const FIXTURE_MARKER = /<meta name="content-source" content="fixtures"\s*\/?>/;

async function listFiles(dir: string): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true, recursive: true });
  return entries.filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name));
}

/** Resolve a root-relative URL path to the file Nginx would serve, or null. */
function resolveToFile(urlPath: string): string | null {
  const pathname = decodeURIComponent(urlPath.split(/[?#]/, 1)[0] ?? '');
  const candidate = join(DIST, pathname);
  if (pathname.endsWith('/')) {
    const index = join(candidate, 'index.html');
    return existsSync(index) ? index : null;
  }
  if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  return null;
}

/** Root-relative references ("/x", not protocol-relative "//x"). */
function extractReferences(source: string): string[] {
  const refs: string[] = [];
  for (const [, value] of source.matchAll(/\s(?:href|src)="(\/(?!\/)[^"]*)"/g)) {
    if (value !== undefined) refs.push(value);
  }
  for (const [, value] of source.matchAll(/url\(\s*["']?(\/(?!\/)[^"')]+)["']?\s*\)/g)) {
    if (value !== undefined) refs.push(value);
  }
  return refs;
}

const problems: string[] = [];

if (!existsSync(DIST)) {
  console.error(`${relative(PROJECT_ROOT, DIST)} not found. Run the build first.`);
  process.exit(1);
}

if (!existsSync(join(DIST, 'index.html'))) {
  problems.push(`${relative(PROJECT_ROOT, join(DIST, 'index.html'))} is missing.`);
}

const files = await listFiles(DIST);

const fontFiles = files.filter((f) => f.includes(`${sep}_astro${sep}fonts${sep}`));
if (fontFiles.length === 0) {
  problems.push(
    'No font files in dist/_astro/fonts/. Check the `fonts` config in astro.config.mjs.',
  );
}

const documents = files.filter((f) => f.endsWith('.html') || f.endsWith('.css'));
let checked = 0;
let fixturePages = 0;
for (const file of documents) {
  const source = await readFile(file, 'utf8');
  if (file.endsWith('.html') && FIXTURE_MARKER.test(source)) fixturePages += 1;
  for (const ref of extractReferences(source)) {
    checked += 1;
    if (resolveToFile(ref) === null) {
      problems.push(`${relative(DIST, file)}: broken reference ${ref}`);
    }
  }
}

if (fixturePages > 0 && !allowFixtures) {
  problems.push(
    `${String(fixturePages)} page(s) were built from fixture content (--mode fixtures). ` +
      'Fixture builds must never be deployed; rebuild with `npm run build`.',
  );
}

if (problems.length > 0) {
  console.error(`Build output verification failed (${String(problems.length)} problem(s)):`);
  for (const p of problems) console.error(`  - ${p}`);
  process.exit(1);
}

console.log(
  `Build output OK: ${String(files.length)} files, ${String(fontFiles.length)} font files, ` +
    `${String(checked)} internal references resolved.`,
);
