/**
 * The site's content provider. Pages import `content` from '@/lib/content'.
 *
 *   const domains = await content.getDomains();
 *   const item = await content.getWorkItemBySlug(slug); // null if missing
 *
 * Drafts are included in the dev server and excluded from builds. Content is
 * validated on first use; any integrity issue fails the build.
 */
import { localContentAdapter } from './local-source';
import { createContentProvider } from './provider';
import { resolveContentSource } from './source';

export const contentSource = resolveContentSource(import.meta.env.MODE);

// Private drafts are for local review only: never build them.
if (contentSource === 'drafts' && !import.meta.env.DEV) {
  throw new Error('`--mode drafts` is for the dev server only (`npm run dev:drafts`).');
}

export const content = createContentProvider(localContentAdapter, {
  includeDrafts: import.meta.env.DEV,
  contentSource,
  cache: !import.meta.env.DEV,
});

export type * from './types';
export { ContentIntegrityError } from './integrity';
