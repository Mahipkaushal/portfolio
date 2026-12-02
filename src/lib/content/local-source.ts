/**
 * Local content adapter: reads Astro content collections and maps entries to
 * the application-level types in ./types. This is the only module that knows
 * content comes from Astro collections.
 */
import { getCollection, render, type CollectionEntry } from 'astro:content';
import type {
  CaseStudy,
  ContentSnapshot,
  ContentSourceAdapter,
  Domain,
  ExperienceEntry,
  Profile,
  WorkItem,
} from './types';

function toProfile(entry: CollectionEntry<'profile'>): Profile {
  const { id, data } = entry;
  return {
    slug: id,
    status: data.status,
    fixture: data.fixture,
    headline: data.headline,
    summary: data.summary,
    render: () => render(entry),
  };
}

function toDomain({ id, data }: CollectionEntry<'domains'>): Domain {
  return {
    slug: id,
    status: data.status,
    fixture: data.fixture,
    title: data.title,
    summary: data.summary,
    description: data.description,
    order: data.order,
    relatedSlugs: data.related.map((ref) => ref.id),
    capabilities: data.capabilities,
  };
}

function toWorkItem({ id, data }: CollectionEntry<'work'>): WorkItem {
  return {
    slug: id,
    status: data.status,
    fixture: data.fixture,
    title: data.title,
    summary: data.summary,
    contribution: data.contribution,
    primaryDomainSlug: data.primaryDomain.id,
    secondaryDomainSlugs: data.secondaryDomains.map((ref) => ref.id),
    ownership: data.ownership,
    role: data.role,
    organisation: data.organisation,
    client: data.client,
    engagement: data.engagement,
    period: data.period,
    technologies: data.technologies,
    featured: data.featured,
    featuredOrder: data.featuredOrder,
    links: data.links,
    cover: data.cover,
  };
}

function toCaseStudy(entry: CollectionEntry<'caseStudies'>): CaseStudy {
  const { id, data } = entry;
  return {
    slug: id,
    status: data.status,
    fixture: data.fixture,
    title: data.title,
    summary: data.summary,
    workSlug: data.work.id,
    updated: data.updated,
    toc: data.toc,
    render: () => render(entry),
  };
}

function toExperienceEntry({ id, data }: CollectionEntry<'experience'>): ExperienceEntry {
  return {
    slug: id,
    status: data.status,
    fixture: data.fixture,
    role: data.role,
    organisation: data.organisation,
    period: data.period,
    location: data.location,
    arrangement: data.arrangement,
    summary: data.summary,
    highlights: data.highlights,
    technologies: data.technologies,
  };
}

export const localContentAdapter: ContentSourceAdapter = {
  async load(): Promise<ContentSnapshot> {
    const [profile, domains, work, caseStudies, experience] = await Promise.all([
      getCollection('profile'),
      getCollection('domains'),
      getCollection('work'),
      getCollection('caseStudies'),
      getCollection('experience'),
    ]);
    return {
      profile: profile.map(toProfile),
      domains: domains.map(toDomain),
      work: work.map(toWorkItem),
      caseStudies: caseStudies.map(toCaseStudy),
      experience: experience.map(toExperienceEntry),
    };
  },
};
