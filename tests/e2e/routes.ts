/**
 * Routes under test and their expected theme. Keep in step with src/pages/.
 */
export interface RouteExpectation {
  path: string;
  theme: 'dark' | 'light';
  /** Placeholder pages must not be indexed. */
  noindex: boolean;
}

export const ROUTES: readonly RouteExpectation[] = [
  { path: '/', theme: 'dark', noindex: true },
  { path: '/work/', theme: 'light', noindex: true },
  { path: '/atlas/', theme: 'dark', noindex: true },
  { path: '/experience/', theme: 'light', noindex: true },
  { path: '/lab/', theme: 'dark', noindex: true },
  { path: '/about/', theme: 'light', noindex: true },
  { path: '/contact/', theme: 'dark', noindex: true },
];

export const SITE_ORIGIN = 'https://mahipkaushal.com';
