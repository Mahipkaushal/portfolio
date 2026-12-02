/**
 * Site-wide configuration: identity, primary navigation, and approved contact links.
 *
 * Only owner-approved values belong here. Do not add contact routes, profiles,
 * or descriptive claims that the owner has not supplied.
 */

/** Root-relative path with a trailing slash, matching `trailingSlash: 'always'`. */
export type SitePath = `/${string}`;

export interface NavItem {
  readonly label: string;
  readonly href: SitePath;
}

export interface ContactLink {
  readonly label: string;
  readonly href: string;
  /** `profile` links get rel="me" so they can be verified as the owner's identities. */
  readonly kind: 'email' | 'profile';
}

export const SITE_NAME = 'Mahip Kaushal';

/** Neutral fallback description. Pages should pass their own. */
export const DEFAULT_DESCRIPTION = 'Personal engineering portfolio of Mahip Kaushal.';

export const PRIMARY_NAV: readonly NavItem[] = [
  { label: 'Work', href: '/work/' },
  { label: 'Atlas', href: '/atlas/' },
  { label: 'Experience', href: '/experience/' },
  { label: 'Lab', href: '/lab/' },
  { label: 'About', href: '/about/' },
  { label: 'Contact', href: '/contact/' },
];

/** Approved by the owner on 2026-12-02. */
export const CONTACT_LINKS: readonly ContactLink[] = [
  { label: 'Email', href: 'mailto:mahipkaushal2905@gmail.com', kind: 'email' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/mahip-kaushal/', kind: 'profile' },
  { label: 'GitHub', href: 'https://github.com/Mahipkaushal', kind: 'profile' },
];

export interface ResumeLink {
  /** The resume page, e.g. `/resume/`. That page offers the PDF download. */
  readonly href: SitePath;
  readonly label: string;
}

/**
 * The approved resume, or `null` until the owner designates one. Setting it
 * adds a resume action to the homepage hero and the contact page. See
 * "Adding the resume" in docs/content-guide.md.
 */
export const RESUME: ResumeLink | null = null;

/** Browser UI colour per theme. Keep in sync with --color-bg in src/styles/tokens.css. */
export const THEME_COLOR = {
  dark: '#0f1113',
  light: '#f7f4ee',
} as const;

export type Theme = keyof typeof THEME_COLOR;
