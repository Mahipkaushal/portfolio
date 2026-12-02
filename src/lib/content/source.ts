/**
 * Which content directory the site is built from.
 *
 * - `content`  (default): real, owner-approved content in `src/content/`.
 * - `fixtures`: clearly labelled sample data in `src/content-fixtures/`, for
 *   layout development and tests only. Selected with Astro's `--mode fixtures`
 *   (e.g. `npm run dev:fixtures`).
 *
 * - `drafts`: `src/content/` plus the owner's private drafts in
 *   `src/content-drafts/` (git-ignored), for reviewing unapproved content
 *   locally. Dev server only (`npm run dev:drafts`); builds refuse it.
 *
 * A fixture build is marked in every page's <head> (see BaseLayout) and the
 * production build-output check refuses it, so fixtures cannot ship.
 */
export type ContentSource = 'content' | 'fixtures' | 'drafts';

/**
 * Directories each source reads, relative to the project root. With several
 * directories, file names must be unique across them: the slug comes from the
 * file name, so a draft named like a committed entry would replace it.
 */
export const CONTENT_ROOTS: Readonly<Record<ContentSource, readonly string[]>> = {
  content: ['src/content'],
  fixtures: ['src/content-fixtures'],
  drafts: ['src/content', 'src/content-drafts'],
};

/** Resolve the content source from Vite/Astro's `import.meta.env.MODE`. */
export function resolveContentSource(mode: string): ContentSource {
  if (mode === 'fixtures' || mode === 'drafts') return mode;
  return 'content';
}
