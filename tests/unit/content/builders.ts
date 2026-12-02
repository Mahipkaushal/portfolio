/**
 * Test data builders: valid, published, non-fixture entries by default.
 * Override only the fields a test cares about.
 */
import type {
  CaseStudy,
  ContentSnapshot,
  Domain,
  ExperienceEntry,
  Profile,
  WorkItem,
} from '@/lib/content/types';

const notRendered = () =>
  Promise.reject(new Error('Markdown bodies are not rendered in unit tests.'));

export function profile(overrides: Partial<Profile> & { slug: string }): Profile {
  return {
    status: 'published',
    fixture: false,
    headline: 'Headline.',
    summary: 'Summary.',
    render: notRendered,
    ...overrides,
  };
}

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
    primaryDomainSlug: 'd-one',
    secondaryDomainSlugs: [],
    ownership: ['primary-developer'],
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
    render: notRendered,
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
    profile: [],
    domains: [domain({ slug: 'd-one' })],
    work: [],
    caseStudies: [],
    experience: [],
    ...parts,
  };
}
