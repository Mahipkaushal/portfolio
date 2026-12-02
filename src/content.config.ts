/**
 * Content collections: schemas for every content type, validated at build time.
 *
 * Entries are read from `src/content/<collection>/`, or from the directories of
 * another content source (`--mode fixtures`, `--mode drafts`; see
 * src/lib/content/source.ts). The file name is the entry's slug. Unknown fields are rejected, so typos fail
 * the build instead of being silently ignored.
 *
 * Cross-entry rules (references, drafts, fixtures, naming) are enforced by
 * src/lib/content/integrity.ts. Authoring guide: docs/content-guide.md.
 */
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import {
  engagement,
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

const roots = CONTENT_ROOTS[resolveContentSource(import.meta.env.MODE)];

/** The slug is the file name without its extension, whichever root it is in. */
const slugFromPath = ({ entry }: { entry: string }): string =>
  (entry.split('/').pop() ?? entry).replace(/\.[^.]+$/, '');

const loader = (collection: string, extensions: string) =>
  glob({
    base: '.',
    pattern: roots.map((root) => `${root}/${collection}/*.{${extensions}}`),
    generateId: slugFromPath,
  });
const dataLoader = (collection: string) => loader(collection, 'yaml,yml');
const markdownLoader = (collection: string) => loader(collection, 'md,mdx');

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

/**
 * Engineering domains: the nodes of the Engineering Atlas. Relationships
 * between domains are not declared here: they come from work items that
 * name one domain as primary and another as secondary (src/lib/atlas).
 */
const domains = defineCollection({
  loader: dataLoader('domains'),
  schema: z.strictObject({
    title: nonEmptyText,
    summary: summaryText,
    description: nonEmptyText.optional(),
    order: z.int().nonnegative(),
    capabilities: z.array(nonEmptyText).default([]),
    ...entryMeta,
  }),
});

/**
 * Work items: metadata for each piece of work. Long-form detail lives in
 * caseStudies. Each item has exactly one primary domain (atlas, filtering,
 * page hierarchy) and any number of secondary domains.
 */
const work = defineCollection({
  loader: dataLoader('work'),
  schema: ({ image }) =>
    z.strictObject({
      title: nonEmptyText,
      /** What the product is, in a sentence. */
      summary: summaryText,
      /** One specific engineering contribution, shown on cards. */
      contribution: summaryText.optional(),
      primaryDomain: reference('domains'),
      secondaryDomains: z.array(reference('domains')).default([]),
      ownership,
      role: nonEmptyText.optional(),
      /** The employer or engaging organisation. */
      organisation: nonEmptyText.optional(),
      /** The client the work was delivered for, when different. */
      client: nonEmptyText.optional(),
      engagement: engagement.optional(),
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
