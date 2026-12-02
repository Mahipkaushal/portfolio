/**
 * Routes under test and their expected theme. Keep in step with src/pages/.
 */
export interface RouteExpectation {
  path: string;
  theme: 'dark' | 'light';
  /** A "coming soon" page for a later milestone; must not be indexed. */
  placeholder: boolean;
}

export const ROUTES: readonly RouteExpectation[] = [
  { path: '/', theme: 'dark', placeholder: false },
  { path: '/work/', theme: 'light', placeholder: true },
  { path: '/atlas/', theme: 'dark', placeholder: false },
  { path: '/experience/', theme: 'light', placeholder: false },
  { path: '/lab/', theme: 'dark', placeholder: true },
  { path: '/about/', theme: 'light', placeholder: false },
  { path: '/contact/', theme: 'dark', placeholder: false },
];

export const SITE_ORIGIN = 'https://mahipkaushal.com';
