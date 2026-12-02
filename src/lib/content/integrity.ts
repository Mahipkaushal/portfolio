/**
 * Cross-entry content integrity rules.
 *
 * Schemas (src/content.config.ts) validate each entry on its own. These rules
 * validate the content as a whole: slugs, references between collections,
 * publication state, fixture isolation, and naming consistency. Any issue
 * fails the build (see provider.ts).
 *
 * Pure functions: no Astro imports, unit-tested in tests/unit/content.
 */
import { SLUG_PATTERN } from './fields';
import type { ContentSource } from './source';
import type { ContentSnapshot, PublicationStatus } from './types';

export type CollectionName = 'profile' | 'domains' | 'work' | 'caseStudies' | 'experience';

export interface ContentIssue {
  collection: CollectionName;
  slug: string;
  message: string;
}

export class ContentIntegrityError extends Error {
  readonly issues: readonly ContentIssue[];

  constructor(issues: readonly ContentIssue[]) {
    const lines = issues.map((i) => `  - ${i.collection}/${i.slug}: ${i.message}`);
    super(
      `Content integrity check failed (${String(issues.length)} issue(s)):\n${lines.join('\n')}`,
    );
    this.name = 'ContentIntegrityError';
    this.issues = issues;
  }
}

interface Entry {
  slug: string;
  status: PublicationStatus;
  fixture: boolean;
}

export function validateContent(
  snapshot: ContentSnapshot,
  { contentSource }: { contentSource: ContentSource },
): ContentIssue[] {
  const issues: ContentIssue[] = [];
  const report = (collection: CollectionName, slug: string, message: string): void => {
    issues.push({ collection, slug, message });
  };

  const collections: [CollectionName, readonly Entry[]][] = [
    ['profile', snapshot.profile],
    ['domains', snapshot.domains],
    ['work', snapshot.work],
    ['caseStudies', snapshot.caseStudies],
    ['experience', snapshot.experience],
  ];

  // ---- Slugs and fixture isolation (every collection) ----
  for (const [collection, entries] of collections) {
    const seen = new Set<string>();
    for (const entry of entries) {
      if (!SLUG_PATTERN.test(entry.slug)) {
        report(collection, entry.slug, 'slug must be lowercase kebab-case (a-z, 0-9, hyphens).');
      }
      const key = entry.slug.toLowerCase();
      if (seen.has(key)) report(collection, entry.slug, 'duplicate slug.');
      seen.add(key);

      if (contentSource !== 'fixtures' && entry.fixture) {
        report(collection, entry.slug, 'fixture entries must live in src/content-fixtures/.');
      }
      if (contentSource === 'fixtures' && !entry.fixture) {
        report(
          collection,
          entry.slug,
          'entries in src/content-fixtures/ must set `fixture: true`.',
        );
      }
    }
  }

  // ---- Profile: a single entry ----
  for (const extra of snapshot.profile.slice(1)) {
    report(
      'profile',
      extra.slug,
      `only one profile entry is allowed; "${snapshot.profile[0]?.slug ?? ''}" already exists.`,
    );
  }

  // ---- References ----
  const statusOf = {
    domains: new Map(snapshot.domains.map((d) => [d.slug, d.status])),
    work: new Map(snapshot.work.map((w) => [w.slug, w.status])),
  };

  const checkReference = (
    from: { collection: CollectionName; entry: Entry },
    target: 'domains' | 'work',
    slug: string,
  ): void => {
    const targetStatus = statusOf[target].get(slug);
    if (targetStatus === undefined) {
      report(from.collection, from.entry.slug, `references missing ${target} entry "${slug}".`);
    } else if (from.entry.status === 'published' && targetStatus === 'draft') {
      report(
        from.collection,
        from.entry.slug,
        `is published but references draft ${target} entry "${slug}".`,
      );
    }
  };

  for (const domain of snapshot.domains) {
    for (const related of domain.relatedSlugs) {
      if (related === domain.slug) report('domains', domain.slug, 'must not relate to itself.');
      else checkReference({ collection: 'domains', entry: domain }, 'domains', related);
    }
  }

  for (const item of snapshot.work) {
    const from = { collection: 'work' as const, entry: item };
    checkReference(from, 'domains', item.primaryDomainSlug);
    const secondary = new Set<string>();
    for (const domainSlug of item.secondaryDomainSlugs) {
      if (domainSlug === item.primaryDomainSlug) {
        report(
          'work',
          item.slug,
          `"${domainSlug}" is the primary domain; remove it from secondaryDomains.`,
        );
      } else if (secondary.has(domainSlug)) {
        report('work', item.slug, `secondary domain "${domainSlug}" is listed twice.`);
      } else {
        checkReference(from, 'domains', domainSlug);
      }
      secondary.add(domainSlug);
    }
  }

  const caseStudiesByWork = new Map<string, string>();
  for (const study of snapshot.caseStudies) {
    checkReference({ collection: 'caseStudies', entry: study }, 'work', study.workSlug);
    const existing = caseStudiesByWork.get(study.workSlug);
    if (existing !== undefined) {
      report(
        'caseStudies',
        study.slug,
        `work item "${study.workSlug}" already has case study "${existing}".`,
      );
    }
    caseStudiesByWork.set(study.workSlug, study.slug);
  }

  // ---- Work items: featuring and links ----
  const featuredOrders = new Map<number, string>();
  for (const item of snapshot.work) {
    if (item.featuredOrder !== undefined && !item.featured) {
      report('work', item.slug, '`featuredOrder` is set but `featured` is false.');
    }
    if (item.featured && item.status === 'published' && item.featuredOrder !== undefined) {
      const clash = featuredOrders.get(item.featuredOrder);
      if (clash !== undefined) {
        report(
          'work',
          item.slug,
          `featuredOrder ${String(item.featuredOrder)} is also used by "${clash}".`,
        );
      }
      featuredOrders.set(item.featuredOrder, item.slug);
    }
    if (item.status === 'published') {
      for (const link of item.links) {
        if (!link.approved) {
          report('work', item.slug, `link "${link.url}" is not approved for publication.`);
        }
      }
    }
  }

  // ---- Technology naming consistency across work and experience ----
  // "TypeScript" vs "Typescript" vs "Type Script" would split filters and look careless.
  const spellings = new Map<string, Set<string>>();
  for (const entry of [...snapshot.work, ...snapshot.experience]) {
    for (const tech of entry.technologies) {
      const key = tech.toLowerCase().replace(/[\s._-]+/g, '');
      const set = spellings.get(key) ?? new Set<string>();
      set.add(tech);
      spellings.set(key, set);
    }
  }
  for (const variants of spellings.values()) {
    if (variants.size > 1) {
      const names = [...variants].sort();
      report(
        'work',
        names.join(' | '),
        'technology is spelled inconsistently; use one spelling everywhere.',
      );
    }
  }

  return issues;
}
