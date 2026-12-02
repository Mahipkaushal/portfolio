import { describe, expect, it, vi } from 'vitest';
import { ContentIntegrityError } from '@/lib/content/integrity';
import { createContentProvider, type ContentProviderOptions } from '@/lib/content/provider';
import type { ContentSnapshot } from '@/lib/content/types';
import { caseStudy, domain, experience, profile, snapshot, workItem } from './builders';

const PRODUCTION: ContentProviderOptions = {
  includeDrafts: false,
  contentSource: 'content',
  cache: true,
};

function providerFor(data: ContentSnapshot, options: Partial<ContentProviderOptions> = {}) {
  const load = vi.fn(() => Promise.resolve(data));
  const provider = createContentProvider({ load }, { ...PRODUCTION, ...options });
  return { provider, load };
}

const slugs = (entries: readonly { slug: string }[]): string[] => entries.map((e) => e.slug);

describe('profile', () => {
  it('returns null when there is no profile', async () => {
    expect(await providerFor(snapshot()).provider.getProfile()).toBeNull();
  });

  it('returns the published profile', async () => {
    const data = snapshot({ profile: [profile({ slug: 'profile', headline: 'Hello.' })] });
    expect((await providerFor(data).provider.getProfile())?.headline).toBe('Hello.');
  });

  it('hides a draft profile in production and shows it in development', async () => {
    const data = snapshot({ profile: [profile({ slug: 'profile', status: 'draft' })] });
    expect(await providerFor(data).provider.getProfile()).toBeNull();
    expect(await providerFor(data, { includeDrafts: true }).provider.getProfile()).not.toBeNull();
  });
});

describe('domains', () => {
  const data = snapshot({
    domains: [
      domain({ slug: 'c', title: 'Charlie', order: 2 }),
      domain({ slug: 'b', title: 'Bravo', order: 1 }),
      domain({ slug: 'a', title: 'Alpha', order: 1 }),
      domain({ slug: 'draft', order: 0, status: 'draft' }),
    ],
  });

  it('sorts by order, then title, so the atlas is stable between builds', async () => {
    const { provider } = providerFor(data);
    expect(slugs(await provider.getDomains())).toEqual(['a', 'b', 'c']);
  });

  it('excludes drafts in production and includes them in development', async () => {
    expect(slugs(await providerFor(data).provider.getDomains())).not.toContain('draft');
    expect(slugs(await providerFor(data, { includeDrafts: true }).provider.getDomains())).toContain(
      'draft',
    );
  });

  it('looks up by slug and returns null when missing or hidden as a draft', async () => {
    const { provider } = providerFor(data);
    expect((await provider.getDomainBySlug('b'))?.title).toBe('Bravo');
    expect(await provider.getDomainBySlug('missing')).toBeNull();
    expect(await provider.getDomainBySlug('draft')).toBeNull();
  });
});

describe('work items', () => {
  const data = snapshot({
    work: [
      workItem({ slug: 'undated', title: 'Undated' }),
      workItem({ slug: 'old', period: { start: '2015-01', end: '2016-01' } }),
      workItem({ slug: 'ongoing', period: { start: '2021-01' } }),
      workItem({ slug: 'recent', period: { start: '2019-01', end: '2023-05' } }),
      workItem({ slug: 'f-second', featured: true, featuredOrder: 2 }),
      workItem({ slug: 'f-first', featured: true, featuredOrder: 1 }),
      workItem({ slug: 'f-unordered', featured: true }),
      workItem({ slug: 'f-draft', featured: true, featuredOrder: 0, status: 'draft' }),
    ],
    caseStudies: [
      caseStudy({ slug: 'cs-recent', workSlug: 'recent' }),
      caseStudy({ slug: 'cs-old', workSlug: 'old', status: 'draft' }),
    ],
  });

  it('sorts ongoing first, then most recent, with undated items last', async () => {
    const { provider } = providerFor(data);
    const dated = slugs(await provider.getWorkItems()).filter((s) => !s.startsWith('f-'));
    expect(dated).toEqual(['ongoing', 'recent', 'old', 'undated']);
  });

  it('returns featured items by featuredOrder, unordered last, drafts excluded', async () => {
    const { provider } = providerFor(data);
    expect(slugs(await provider.getFeaturedWorkItems())).toEqual([
      'f-first',
      'f-second',
      'f-unordered',
    ]);
  });

  it('links a work item to its case study only when the case study is visible', async () => {
    const { provider } = providerFor(data);
    expect((await provider.getWorkItemBySlug('recent'))?.caseStudySlug).toBe('cs-recent');
    expect((await provider.getWorkItemBySlug('old'))?.caseStudySlug).toBeUndefined();

    const dev = providerFor(data, { includeDrafts: true }).provider;
    expect((await dev.getWorkItemBySlug('old'))?.caseStudySlug).toBe('cs-old');
  });

  it('returns null for missing work items and case studies', async () => {
    const { provider } = providerFor(data);
    expect(await provider.getWorkItemBySlug('missing')).toBeNull();
    expect(await provider.getCaseStudyBySlug('missing')).toBeNull();
    expect(await provider.getCaseStudyBySlug('cs-old')).toBeNull();
    expect((await provider.getCaseStudyBySlug('cs-recent'))?.workSlug).toBe('recent');
  });
});

describe('experience', () => {
  it('lists current roles first, then by most recent end and start dates', async () => {
    const { provider } = providerFor(
      snapshot({
        experience: [
          experience({ slug: 'early', period: { start: '2010-01', end: '2012-01' } }),
          experience({ slug: 'current', period: { start: '2022-01' } }),
          experience({ slug: 'previous', period: { start: '2015-01', end: '2021-12' } }),
          experience({ slug: 'draft', period: { start: '2023-01' }, status: 'draft' }),
        ],
      }),
    );
    expect(slugs(await provider.getExperience())).toEqual(['current', 'previous', 'early']);
  });
});

describe('integrity and caching', () => {
  it('rejects every method with ContentIntegrityError listing the issues', async () => {
    const { provider } = providerFor(
      snapshot({ work: [workItem({ slug: 'w', primaryDomainSlug: 'missing-domain' })] }),
    );
    await expect(provider.ready()).rejects.toBeInstanceOf(ContentIntegrityError);
    await expect(provider.getWorkItems()).rejects.toThrow(/missing-domain/);
  });

  it('loads once when caching (builds) and on every call when not (dev server)', async () => {
    const cached = providerFor(snapshot());
    await cached.provider.getDomains();
    await cached.provider.getExperience();
    expect(cached.load).toHaveBeenCalledTimes(1);

    const uncached = providerFor(snapshot(), { cache: false });
    await uncached.provider.getDomains();
    await uncached.provider.getExperience();
    expect(uncached.load).toHaveBeenCalledTimes(2);
  });
});
