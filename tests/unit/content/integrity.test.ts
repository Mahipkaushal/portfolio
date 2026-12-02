import { describe, expect, it } from 'vitest';
import { validateContent, type ContentIssue } from '@/lib/content/integrity';
import type { ContentSource } from '@/lib/content/source';
import type { ContentSnapshot } from '@/lib/content/types';
import { caseStudy, domain, experience, profile, snapshot, workItem } from './builders';

function issues(data: ContentSnapshot, contentSource: ContentSource = 'content'): string[] {
  return validateContent(data, { contentSource }).map(
    (i: ContentIssue) => `${i.collection}/${i.slug}: ${i.message}`,
  );
}

describe('validateContent', () => {
  it('accepts consistent content', () => {
    const data = snapshot({
      domains: [
        domain({ slug: 'd-one', relatedSlugs: ['d-two'] }),
        domain({ slug: 'd-two', relatedSlugs: ['d-one'] }),
      ],
      work: [workItem({ slug: 'w-one', technologies: ['TypeScript'] })],
      caseStudies: [caseStudy({ slug: 'cs-one', workSlug: 'w-one' })],
      experience: [experience({ slug: 'role', technologies: ['TypeScript'] })],
    });
    expect(issues(data)).toEqual([]);
  });

  describe('profile', () => {
    it('allows at most one profile entry', () => {
      const result = issues(
        snapshot({ profile: [profile({ slug: 'profile' }), profile({ slug: 'profile-two' })] }),
      );
      expect(result).toEqual([
        'profile/profile-two: only one profile entry is allowed; "profile" already exists.',
      ]);
    });

    it('applies fixture isolation to the profile', () => {
      const result = issues(snapshot({ profile: [profile({ slug: 'profile', fixture: true })] }));
      expect(result).toEqual([
        'profile/profile: fixture entries must live in src/content-fixtures/.',
      ]);
    });
  });

  describe('slugs', () => {
    it('rejects slugs that are not lowercase kebab-case', () => {
      const result = issues(snapshot({ domains: [domain({ slug: 'Bad_Slug' })] }));
      expect(result).toEqual([expect.stringMatching(/domains\/Bad_Slug: slug must be/)]);
    });

    it('rejects duplicate slugs within a collection, ignoring case', () => {
      const result = issues(
        snapshot({ experience: [experience({ slug: 'role' }), experience({ slug: 'role' })] }),
      );
      expect(result).toEqual(['experience/role: duplicate slug.']);
    });
  });

  describe('references', () => {
    it('rejects references to missing entries', () => {
      const result = issues(
        snapshot({
          domains: [domain({ slug: 'd-one', relatedSlugs: ['nope'] })],
          work: [workItem({ slug: 'w', primaryDomainSlug: 'ghost' })],
          caseStudies: [caseStudy({ slug: 'cs', workSlug: 'missing-work' })],
        }),
      );
      expect(result).toEqual([
        'domains/d-one: references missing domains entry "nope".',
        'work/w: references missing domains entry "ghost".',
        'caseStudies/cs: references missing work entry "missing-work".',
      ]);
    });

    it('checks secondary domains: exist, not the primary, listed once', () => {
      const result = issues(
        snapshot({
          domains: [domain({ slug: 'd-one' }), domain({ slug: 'd-two', status: 'draft' })],
          work: [
            workItem({
              slug: 'w',
              primaryDomainSlug: 'd-one',
              secondaryDomainSlugs: ['d-one', 'ghost', 'd-two', 'ghost'],
            }),
          ],
        }),
      );
      expect(result).toEqual([
        'work/w: "d-one" is the primary domain; remove it from secondaryDomains.',
        'work/w: references missing domains entry "ghost".',
        'work/w: is published but references draft domains entry "d-two".',
        'work/w: secondary domain "ghost" is listed twice.',
      ]);
    });

    it('rejects a domain related to itself', () => {
      const result = issues(
        snapshot({ domains: [domain({ slug: 'd-one', relatedSlugs: ['d-one'] })] }),
      );
      expect(result).toEqual(['domains/d-one: must not relate to itself.']);
    });

    it('rejects published entries that reference drafts, but allows drafts to', () => {
      const result = issues(
        snapshot({
          domains: [domain({ slug: 'd-one', status: 'draft' })],
          work: [
            workItem({ slug: 'published', primaryDomainSlug: 'd-one' }),
            workItem({ slug: 'draft', primaryDomainSlug: 'd-one', status: 'draft' }),
          ],
        }),
      );
      expect(result).toEqual([
        'work/published: is published but references draft domains entry "d-one".',
      ]);
    });

    it('allows at most one case study per work item', () => {
      const result = issues(
        snapshot({
          work: [workItem({ slug: 'w' })],
          caseStudies: [
            caseStudy({ slug: 'cs-a', workSlug: 'w' }),
            caseStudy({ slug: 'cs-b', workSlug: 'w' }),
          ],
        }),
      );
      expect(result).toEqual(['caseStudies/cs-b: work item "w" already has case study "cs-a".']);
    });
  });

  describe('fixtures', () => {
    it('rejects fixture entries in real content', () => {
      const result = issues(snapshot({ domains: [domain({ slug: 'd-one', fixture: true })] }));
      expect(result).toEqual([
        'domains/d-one: fixture entries must live in src/content-fixtures/.',
      ]);
    });

    it('rejects fixture entries among private drafts', () => {
      const result = issues(
        snapshot({ domains: [domain({ slug: 'd-one', fixture: true })] }),
        'drafts',
      );
      expect(result).toEqual([
        'domains/d-one: fixture entries must live in src/content-fixtures/.',
      ]);
    });

    it('requires every fixture-source entry to be marked as a fixture', () => {
      const result = issues(snapshot(), 'fixtures');
      expect(result).toEqual([
        'domains/d-one: entries in src/content-fixtures/ must set `fixture: true`.',
      ]);
    });
  });

  describe('work items', () => {
    it('rejects featuredOrder on non-featured items and duplicate featured orders', () => {
      const result = issues(
        snapshot({
          work: [
            workItem({ slug: 'not-featured', featuredOrder: 1 }),
            workItem({ slug: 'f-a', featured: true, featuredOrder: 1 }),
            workItem({ slug: 'f-b', featured: true, featuredOrder: 1 }),
          ],
        }),
      );
      expect(result).toEqual([
        'work/not-featured: `featuredOrder` is set but `featured` is false.',
        'work/f-b: featuredOrder 1 is also used by "f-a".',
      ]);
    });

    it('rejects unapproved links on published items only', () => {
      const link = {
        label: 'Repo',
        url: 'https://example.com/',
        kind: 'source',
        approved: false,
      } as const;
      const result = issues(
        snapshot({
          work: [
            workItem({ slug: 'published', links: [link] }),
            workItem({ slug: 'draft', links: [link], status: 'draft' }),
          ],
        }),
      );
      expect(result).toEqual([
        'work/published: link "https://example.com/" is not approved for publication.',
      ]);
    });
  });

  it('flags technologies spelled inconsistently across work and experience', () => {
    const result = issues(
      snapshot({
        work: [workItem({ slug: 'w', technologies: ['TypeScript', 'Node.js'] })],
        experience: [experience({ slug: 'role', technologies: ['Typescript', 'NodeJS'] })],
      }),
    );
    expect(result).toEqual([
      'work/TypeScript | Typescript: technology is spelled inconsistently; use one spelling everywhere.',
      'work/Node.js | NodeJS: technology is spelled inconsistently; use one spelling everywhere.',
    ]);
  });
});
