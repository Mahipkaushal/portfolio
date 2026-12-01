/**
 * Navigation helpers. Pure functions so they can be unit-tested.
 */

/** Normalise a pathname so comparisons are independent of the trailing slash. */
export function normalisePath(pathname: string): string {
  return pathname.endsWith('/') ? pathname : `${pathname}/`;
}

/**
 * The `aria-current` value for a navigation link:
 * - `'page'` when the link points to the current page;
 * - `'true'` when the current page is inside the link's section (e.g. /work/x under /work/);
 * - `undefined` otherwise, so the attribute is omitted.
 */
export function ariaCurrentFor(linkHref: string, currentPath: string): 'page' | 'true' | undefined {
  const link = normalisePath(linkHref);
  const current = normalisePath(currentPath);
  if (current === link) return 'page';
  if (link !== '/' && current.startsWith(link)) return 'true';
  return undefined;
}
