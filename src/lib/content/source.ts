/**
 * Which content directory the site is built from.
 *
 * - `content`  (default): real, owner-approved content in `src/content/`.
 * - `fixtures`: clearly labelled sample data in `src/content-fixtures/`, for
 *   layout development and tests only. Selected with Astro's `--mode fixtures`
 *   (e.g. `npm run dev:fixtures`).
 *
 * A fixture build is marked in every page's <head> (see BaseLayout) and the
 * production build-output check refuses it, so fixtures cannot ship.
 */
export type ContentSource = 'content' | 'fixtures';

/** Directories relative to the project root, as Astro's glob loader expects. */
export const CONTENT_ROOTS: Readonly<Record<ContentSource, string>> = {
  content: 'src/content',
  fixtures: 'src/content-fixtures',
};

/** Resolve the content source from Vite/Astro's `import.meta.env.MODE`. */
export function resolveContentSource(mode: string): ContentSource {
  return mode === 'fixtures' ? 'fixtures' : 'content';
}
