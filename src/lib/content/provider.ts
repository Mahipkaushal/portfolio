/**
 * Content provider: turns a source adapter's raw snapshot into the filtered,
 * sorted, validated content that pages consume.
 *
 * All sorting, filtering, draft exclusion, and lookup behaviour lives here, so
 * it is defined once and unit-tested independently of Astro.
 */
import { ContentIntegrityError, validateContent } from './integrity';
import type { ContentSource } from './source';
import type {
  CaseStudy,
  ContentSnapshot,
  ContentSourceAdapter,
  Domain,
  ExperienceEntry,
  PortfolioContentProvider,
  Profile,
  WorkItem,
} from './types';

export interface ContentProviderOptions {
  /** Include `draft` entries. True in development, false in production builds. */
  includeDrafts: boolean;
  contentSource: ContentSource;
  /**
   * Reuse the first load for the life of the process. Enable for builds;
   * disable in the dev server so content edits are picked up.
   */
  cache: boolean;
}

const byTitle = (a: { title: string }, b: { title: string }): number =>
  a.title.localeCompare(b.title, 'en');

/** Atlas order, then title: deterministic between builds. */
export function sortDomains(domains: readonly Domain[]): Domain[] {
  return [...domains].sort((a, b) => a.order - b.order || byTitle(a, b));
}

/** Ongoing or most recent first; undated items last; then title. */
export function sortWorkItems(items: readonly WorkItem[]): WorkItem[] {
  const recency = (item: WorkItem): string =>
    item.period === undefined ? '' : (item.period.end ?? '9999-12');
  return [...items].sort(
    (a, b) =>
      recency(b).localeCompare(recency(a)) ||
      (b.period?.start ?? '').localeCompare(a.period?.start ?? '') ||
      byTitle(a, b),
  );
}

/** Featured items by `featuredOrder` (unset last), then the normal work order. */
export function sortFeaturedWorkItems(items: readonly WorkItem[]): WorkItem[] {
  const featured = sortWorkItems(items.filter((item) => item.featured));
  return featured.sort(
    (a, b) =>
      (a.featuredOrder ?? Number.MAX_SAFE_INTEGER) - (b.featuredOrder ?? Number.MAX_SAFE_INTEGER),
  );
}

/** Current roles first, then by end date and start date, most recent first. */
export function sortExperience(entries: readonly ExperienceEntry[]): ExperienceEntry[] {
  return [...entries].sort(
    (a, b) =>
      (b.period.end ?? '9999-12').localeCompare(a.period.end ?? '9999-12') ||
      b.period.start.localeCompare(a.period.start) ||
      a.role.localeCompare(b.role, 'en'),
  );
}

interface VisibleContent {
  profile: Profile | null;
  domains: Domain[];
  work: WorkItem[];
  featuredWork: WorkItem[];
  caseStudies: CaseStudy[];
  experience: ExperienceEntry[];
}

/** Apply draft filtering, sorting, and cross-links to a validated snapshot. */
export function prepareContent(
  snapshot: ContentSnapshot,
  { includeDrafts }: Pick<ContentProviderOptions, 'includeDrafts'>,
): VisibleContent {
  const isVisible = (entry: { status: string }): boolean =>
    includeDrafts || entry.status === 'published';

  const caseStudies = snapshot.caseStudies.filter(isVisible);
  const caseStudyByWork = new Map(caseStudies.map((s) => [s.workSlug, s.slug]));

  const work = sortWorkItems(
    snapshot.work.filter(isVisible).map((item) => ({
      ...item,
      caseStudySlug: caseStudyByWork.get(item.slug),
    })),
  );

  return {
    // Integrity rules allow at most one profile entry.
    profile: snapshot.profile.find(isVisible) ?? null,
    domains: sortDomains(snapshot.domains.filter(isVisible)),
    work,
    featuredWork: sortFeaturedWorkItems(work),
    caseStudies,
    experience: sortExperience(snapshot.experience.filter(isVisible)),
  };
}

export function createContentProvider(
  adapter: ContentSourceAdapter,
  options: ContentProviderOptions,
): PortfolioContentProvider {
  let cached: Promise<VisibleContent> | undefined;

  const load = async (): Promise<VisibleContent> => {
    const snapshot = await adapter.load();
    const issues = validateContent(snapshot, { contentSource: options.contentSource });
    if (issues.length > 0) throw new ContentIntegrityError(issues);
    return prepareContent(snapshot, options);
  };

  const content = (): Promise<VisibleContent> => {
    if (!options.cache) return load();
    cached ??= load();
    return cached;
  };

  const findBySlug = <T extends { slug: string }>(entries: readonly T[], slug: string): T | null =>
    entries.find((entry) => entry.slug === slug) ?? null;

  return {
    getProfile: async () => (await content()).profile,
    getDomains: async () => (await content()).domains,
    getDomainBySlug: async (slug) => findBySlug((await content()).domains, slug),
    getWorkItems: async () => (await content()).work,
    getFeaturedWorkItems: async () => (await content()).featuredWork,
    getWorkItemBySlug: async (slug) => findBySlug((await content()).work, slug),
    getCaseStudyBySlug: async (slug) => findBySlug((await content()).caseStudies, slug),
    getExperience: async () => (await content()).experience,
    ready: async () => {
      await content();
    },
  };
}
