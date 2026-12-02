/**
 * Application-level content types and the content provider contract.
 *
 * Pages depend on these types, never on Astro collection entries or on a
 * storage mechanism. Any source (local files today, possibly a build-time CMS
 * later) is adapted into a `ContentSnapshot` and served through
 * `PortfolioContentProvider`. See docs/content-guide.md.
 */
import type { ImageMetadata } from 'astro';
import type { render } from 'astro:content';

export type PublicationStatus = 'draft' | 'published';
/** See `ownershipRole` in ./fields for definitions. */
export type Ownership =
  | 'primary-developer'
  | 'backend-owner'
  | 'frontend-owner'
  | 'co-lead'
  | 'technical-lead'
  | 'delivery-owner'
  | 'contributor'
  | 'integrator'
  | 'ai-assisted';
export type Engagement = 'employment' | 'contract' | 'personal';
export type WorkArrangement = 'on-site' | 'hybrid' | 'remote';
export type LinkKind = 'source' | 'demo' | 'article' | 'other';

/** `YYYY-MM`. */
export type YearMonth = string;

export interface Period {
  start: YearMonth;
  /** Undefined while ongoing. */
  end?: YearMonth | undefined;
}

export interface ExternalLink {
  label: string;
  url: string;
  kind: LinkKind;
  approved: boolean;
}

export interface CoverImage {
  src: ImageMetadata;
  alt: string;
}

interface EntryBase {
  /** Stable identifier from the file name. Used in URLs. */
  slug: string;
  status: PublicationStatus;
  fixture: boolean;
}

export interface Domain extends EntryBase {
  title: string;
  summary: string;
  description?: string | undefined;
  /** Position in the atlas and domain lists; lower comes first. */
  order: number;
  relatedSlugs: readonly string[];
  capabilities: readonly string[];
}

export interface WorkItem extends EntryBase {
  title: string;
  /** What the product is, in a sentence. */
  summary: string;
  /** One specific engineering contribution. */
  contribution?: string | undefined;
  primaryDomainSlug: string;
  secondaryDomainSlugs: readonly string[];
  /** One or more ownership roles, in the order they should be shown. */
  ownership: readonly Ownership[];
  role?: string | undefined;
  organisation?: string | undefined;
  client?: string | undefined;
  engagement?: Engagement | undefined;
  period?: Period | undefined;
  technologies: readonly string[];
  featured: boolean;
  featuredOrder?: number | undefined;
  links: readonly ExternalLink[];
  cover?: CoverImage | undefined;
  /** Set by the provider when a visible case study exists for this item. */
  caseStudySlug?: string | undefined;
}

/** What rendering a Markdown/MDX body yields: the component and its headings. */
export type RenderedBody = Awaited<ReturnType<typeof render>>;

export interface CaseStudy extends EntryBase {
  title: string;
  summary: string;
  workSlug: string;
  updated?: YearMonth | undefined;
  /** Show a table of contents built from the body's headings. */
  toc: boolean;
  /** Render the long-form body. Called only by the case-study page. */
  render: () => Promise<RenderedBody>;
}

export interface ExperienceEntry extends EntryBase {
  role: string;
  organisation: string;
  period: Period;
  location?: string | undefined;
  arrangement?: WorkArrangement | undefined;
  summary?: string | undefined;
  highlights: readonly string[];
  technologies: readonly string[];
}

/**
 * The owner's professional profile: the homepage positioning statement and
 * summary, and the About page body. A single entry.
 */
export interface Profile extends EntryBase {
  /** Role and positioning statement shown in the homepage hero. */
  headline: string;
  /** Concise professional summary. Also the homepage meta description. */
  summary: string;
  /** Render the About page body. */
  render: () => Promise<RenderedBody>;
}

/** Every entry from a source, unfiltered (drafts included). */
export interface ContentSnapshot {
  profile: readonly Profile[];
  domains: readonly Domain[];
  work: readonly WorkItem[];
  caseStudies: readonly CaseStudy[];
  experience: readonly ExperienceEntry[];
}

/** Adapts a storage mechanism (local files, a CMS, ...) into a snapshot. */
export interface ContentSourceAdapter {
  load(): Promise<ContentSnapshot>;
}

/**
 * The only way pages read content. Results are already filtered (drafts
 * excluded in production) and sorted. Lookups return `null` when not found.
 */
export interface PortfolioContentProvider {
  /** The profile, or `null` until one is published. */
  getProfile(): Promise<Profile | null>;
  getDomains(): Promise<readonly Domain[]>;
  getDomainBySlug(slug: string): Promise<Domain | null>;
  getWorkItems(): Promise<readonly WorkItem[]>;
  getFeaturedWorkItems(): Promise<readonly WorkItem[]>;
  getWorkItemBySlug(slug: string): Promise<WorkItem | null>;
  getCaseStudyBySlug(slug: string): Promise<CaseStudy | null>;
  getExperience(): Promise<readonly ExperienceEntry[]>;
  /** Load and validate everything; rejects with ContentIntegrityError on problems. */
  ready(): Promise<void>;
}
