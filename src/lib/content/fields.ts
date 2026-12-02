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
 * What the portfolio owner was responsible for on a piece of work. A work item
 * lists one or more, so attribution is always explicit. None of these means
 * "built alone": sole repository authorship is still `primary-developer`.
 *
 * - `primary-developer`: owned most of the relevant implementation.
 * - `backend-owner` / `frontend-owner`: owned a defined backend or frontend
 *   area, not necessarily the whole product.
 * - `co-lead`: shared technical ownership with another engineer.
 * - `technical-lead`: technical direction and coordination.
 * - `delivery-owner`: requirements, planning, coordination, testing, and
 *   release. Does not imply writing all of the code.
 * - `contributor`: implemented a defined part of the product.
 * - `integrator`: packaged, integrated, deployed, or released the product
 *   without owning its core logic.
 * - `ai-assisted`: wrote the specifications, directed AI coding agents, and
 *   reviewed and validated their output. Not the same as writing all the code.
 */
export const ownershipRole = z.enum([
  'primary-developer',
  'backend-owner',
  'frontend-owner',
  'co-lead',
  'technical-lead',
  'delivery-owner',
  'contributor',
  'integrator',
  'ai-assisted',
]);

export const ownership = z
  .array(ownershipRole)
  .min(1)
  .refine((roles) => new Set(roles).size === roles.length, {
    error: 'List each ownership role once.',
  });

/**
 * How the work was carried out. Omit it when it is not confirmed: never infer
 * an employer or client relationship from a brand or repository name.
 * - `employment`: as an employee, for the employer or one of its clients.
 * - `contract`: a direct freelance or contract engagement.
 * - `personal`: a personal or side project.
 */
export const engagement = z.enum(['employment', 'contract', 'personal']);

export const workArrangement = z.enum(['on-site', 'hybrid', 'remote']);

/** Fields shared by every collection. */
export const entryMeta = {
  status: publicationStatus,
  /** Marks sample data. Must be `true` in src/content-fixtures and absent elsewhere. */
  fixture: z.boolean().default(false),
};
