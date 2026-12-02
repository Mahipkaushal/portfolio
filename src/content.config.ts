/**
 * Content collections: schemas for every content type, validated at build time.
 *
 * Entries are read from `src/content/<collection>/` or, with `--mode fixtures`,
 * from `src/content-fixtures/<collection>/` (see src/lib/content/source.ts).
 * The file name is the entry's slug. Unknown fields are rejected, so typos fail
 * the build instead of being silently ignored.
 *
 * Cross-entry rules (references, drafts, fixtures, naming) are enforced by
 * src/lib/content/integrity.ts. Authoring guide: docs/content-guide.md.
 */
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import {
  entryMeta,
  externalLink,
  nonEmptyText,
  ownership,
  period,
  summaryText,
  workArrangement,
  yearMonth,
} from '@/lib/content/fields';
import { CONTENT_ROOTS, resolveContentSource } from '@/lib/content/source';

const root = CONTENT_ROOTS[resolveContentSource(import.meta.env.MODE)];
const dataLoader = (collection: string) =>
  glob({ pattern: '*.{yaml,yml}', base: `${root}/${collection}` });
const markdownLoader = (collection: string) =>
  glob({ pattern: '*.{md,mdx}', base: `${root}/${collection}` });

/**
 * The owner's profile: a single Markdown/MDX entry. Frontmatter holds the
 * homepage positioning statement and summary; the body is the About page.
 */
const profile = defineCollection({
  loader: markdownLoader('profile'),
  schema: z.strictObject({
    headline: nonEmptyText,
    summary: summaryText,
    ...entryMeta,
  }),
});

/** Engineering domains: the nodes of the Engineering Atlas. */
const domains = defineCollection({
  loader: dataLoader('domains'),
  schema: z.strictObject({
    title: nonEmptyText,
    summary: summaryText,
    description: nonEmptyText.optional(),
    order: z.int().nonnegative(),
    related: z.array(reference('domains')).default([]),
    capabilities: z.array(nonEmptyText).default([]),
    ...entryMeta,
  }),
});

/** Work items: metadata for each piece of work. Long-form detail lives in caseStudies. */
const work = defineCollection({
  loader: dataLoader('work'),
  schema: ({ image }) =>
    z.strictObject({
      title: nonEmptyText,
      summary: summaryText,
      domains: z.array(reference('domains')).min(1),
      ownership,
      role: nonEmptyText.optional(),
      organisation: nonEmptyText.optional(),
      period: period.optional(),
      technologies: z.array(nonEmptyText).default([]),
      featured: z.boolean().default(false),
      featuredOrder: z.int().nonnegative().optional(),
      links: z.array(externalLink).default([]),
      cover: z.strictObject({ src: image(), alt: nonEmptyText }).optional(),
      ...entryMeta,
    }),
});

/** Long-form case studies (Markdown or MDX), one per work item at most. */
const caseStudies = defineCollection({
  loader: markdownLoader('case-studies'),
  schema: z.strictObject({
    title: nonEmptyText,
    summary: summaryText,
    work: reference('work'),
    updated: yearMonth.optional(),
    toc: z.boolean().default(true),
    ...entryMeta,
  }),
});

/** Career history: one file per role. */
const experience = defineCollection({
  loader: dataLoader('experience'),
  schema: z.strictObject({
    role: nonEmptyText,
    organisation: nonEmptyText,
    period,
    location: nonEmptyText.optional(),
    arrangement: workArrangement.optional(),
    summary: summaryText.optional(),
    highlights: z.array(nonEmptyText).default([]),
    technologies: z.array(nonEmptyText).default([]),
    ...entryMeta,
  }),
});

export const collections = { profile, domains, work, caseStudies, experience };
