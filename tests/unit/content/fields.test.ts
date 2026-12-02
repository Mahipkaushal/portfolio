import { describe, expect, it } from 'vitest';
import {
  SLUG_PATTERN,
  externalLink,
  ownership,
  period,
  publicationStatus,
  yearMonth,
} from '@/lib/content/fields';
import { resolveContentSource } from '@/lib/content/source';

describe('yearMonth', () => {
  it.each(['2024-03', '1999-12', '2030-01'])('accepts %s', (value) => {
    expect(yearMonth.safeParse(value).success).toBe(true);
  });

  it.each(['2024-13', '2024-00', '2024-3', '2024-03-01', '24-03', 'March 2024'])(
    'rejects %s',
    (value) => {
      expect(yearMonth.safeParse(value).success).toBe(false);
    },
  );
});

describe('period', () => {
  it('accepts an ongoing period and a period ending on or after its start', () => {
    expect(period.safeParse({ start: '2020-01' }).success).toBe(true);
    expect(period.safeParse({ start: '2020-01', end: '2020-01' }).success).toBe(true);
    expect(period.safeParse({ start: '2020-01', end: '2022-06' }).success).toBe(true);
  });

  it('rejects an end before the start, and unknown fields', () => {
    expect(period.safeParse({ start: '2022-06', end: '2020-01' }).success).toBe(false);
    expect(period.safeParse({ start: '2020-01', finish: '2021-01' }).success).toBe(false);
  });
});

describe('publicationStatus', () => {
  it('defaults to draft so publishing is always explicit', () => {
    expect(publicationStatus.parse(undefined)).toBe('draft');
  });
});

describe('externalLink', () => {
  it('accepts a public HTTPS link and defaults to unapproved', () => {
    const parsed = externalLink.parse({ label: 'Repo', url: 'https://github.com/example/repo' });
    expect(parsed).toMatchObject({ kind: 'other', approved: false });
  });

  it.each([
    'http://example.com/',
    'https://localhost:3000/',
    'https://10.0.0.5/admin',
    'javascript:alert(1)',
    'not a url',
  ])('rejects %s (non-HTTPS, local, internal, or invalid)', (url) => {
    expect(externalLink.safeParse({ label: 'Link', url }).success).toBe(false);
  });

  it('rejects unknown fields', () => {
    expect(
      externalLink.safeParse({ label: 'Repo', url: 'https://example.com/', aproved: true }).success,
    ).toBe(false);
  });
});

describe('SLUG_PATTERN', () => {
  it.each(['distributed-systems', 'api2', 'a'])('accepts %s', (slug) => {
    expect(SLUG_PATTERN.test(slug)).toBe(true);
  });

  it.each(['Distributed', 'two--hyphens', '-leading', 'trailing-', 'under_score', 'sp ace'])(
    'rejects %s',
    (slug) => {
      expect(SLUG_PATTERN.test(slug)).toBe(false);
    },
  );
});

describe('ownership', () => {
  it('accepts one or more distinct roles', () => {
    expect(ownership.parse(['backend-owner', 'integrator'])).toEqual([
      'backend-owner',
      'integrator',
    ]);
  });

  it.each([[[]], [['contributor', 'contributor']], [['sole']]])('rejects %j', (roles) => {
    expect(ownership.safeParse(roles).success).toBe(false);
  });
});

describe('resolveContentSource', () => {
  it('uses fixtures or drafts only in those modes', () => {
    expect(resolveContentSource('fixtures')).toBe('fixtures');
    expect(resolveContentSource('drafts')).toBe('drafts');
    expect(resolveContentSource('production')).toBe('content');
    expect(resolveContentSource('development')).toBe('content');
  });
});
