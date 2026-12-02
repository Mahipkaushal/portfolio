/**
 * Test data builders: valid, published, non-fixture entries by default.
 * Override only the fields a test cares about.
 */
import type {
  CaseStudy,
  ContentSnapshot,
  Domain,
  ExperienceEntry,
  WorkItem,
} from '@/lib/content/types';

export function domain(overrides: Partial<Domain> & { slug: string }): Domain {
  return {
    status: 'published',
    fixture: false,
    title: `Domain ${overrides.slug}`,
    summary: 'Summary.',
    order: 0,
    relatedSlugs: [],
    capabilities: [],
    ...overrides,
  };
}

export function workItem(overrides: Partial<WorkItem> & { slug: string }): WorkItem {
  return {
    status: 'published',
    fixture: false,
    title: `Work ${overrides.slug}`,
    summary: 'Summary.',
    domainSlugs: ['d-one'],
    ownership: 'sole',
    technologies: [],
    featured: false,
    links: [],
    ...overrides,
  };
}

export function caseStudy(
  overrides: Partial<CaseStudy> & { slug: string; workSlug: string },
): CaseStudy {
  return {
    status: 'published',
    fixture: false,
    title: `Case study ${overrides.slug}`,
    summary: 'Summary.',
    toc: true,
    render: () => Promise.reject(new Error('Case studies are not rendered in unit tests.')),
    ...overrides,
  };
}

export function experience(
  overrides: Partial<ExperienceEntry> & { slug: string },
): ExperienceEntry {
  return {
    status: 'published',
    fixture: false,
    role: `Role ${overrides.slug}`,
    organisation: 'Organisation',
    period: { start: '2020-01' },
    highlights: [],
    technologies: [],
    ...overrides,
  };
}

export function snapshot(parts: Partial<ContentSnapshot> = {}): ContentSnapshot {
  return {
    domains: [domain({ slug: 'd-one' })],
    work: [],
    caseStudies: [],
    experience: [],
    ...parts,
  };
}
