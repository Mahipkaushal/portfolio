/**
 * Reusable field schemas for content collections (src/content.config.ts).
 *
 * Kept free of `astro:content` imports so they can be unit-tested and reused
 * to validate content from any future source (e.g. a build-time CMS adapter,
 * whose data must be treated as untrusted input).
 */
import { z } from 'astro/zod';

/** Lowercase kebab-case, e.g. `distributed-systems`. Used for every slug. */
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Trimmed text that must not be empty. */
export const nonEmptyText = z.string().trim().min(1);

/** Short summary used on cards and in metadata descriptions. */
export const summaryText = nonEmptyText.max(280);

/** Month precision date: `YYYY-MM`. Compares correctly as a string. */
export const yearMonth = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Use the format YYYY-MM, e.g. 2024-03.');

/** A date range. Omit `end` for an ongoing period. */
export const period = z
  .strictObject({
    start: yearMonth,
    end: yearMonth.optional(),
  })
  .refine((p) => p.end === undefined || p.end >= p.start, {
    error: '`end` must not be before `start`.',
    path: ['end'],
  });

/**
 * Publication status. Defaults to `draft`, so publishing is always an explicit
 * decision. Drafts are excluded from production builds.
 */
export const publicationStatus = z.enum(['draft', 'published']).default('draft');

/**
 * An outbound link. HTTPS only. `approved` must be set to `true` by the owner
 * before a published entry may include the link.
 */
export const externalLink = z.strictObject({
  label: nonEmptyText,
  url: z.url({ protocol: /^https$/, hostname: z.regexes.domain }),
  kind: z.enum(['source', 'demo', 'article', 'other']).default('other'),
  approved: z.boolean().default(false),
});

/**
 * How much of a piece of work the portfolio owner is responsible for.
 * Required, so attribution is always stated explicitly.
 * - `sole`: built individually.
 * - `lead`: led the work or a significant part of it within a team.
 * - `contributor`: contributed as a team member.
 */
export const ownership = z.enum(['sole', 'lead', 'contributor']);

export const workArrangement = z.enum(['on-site', 'hybrid', 'remote']);

/** Fields shared by every collection. */
export const entryMeta = {
  status: publicationStatus,
  /** Marks sample data. Must be `true` in src/content-fixtures and absent elsewhere. */
  fixture: z.boolean().default(false),
};
