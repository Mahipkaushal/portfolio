import { describe, expect, it } from 'vitest';
import { ariaCurrentFor, normalisePath } from '@/lib/navigation';

describe('normalisePath', () => {
  it('adds a trailing slash only when missing', () => {
    expect(normalisePath('/about')).toBe('/about/');
    expect(normalisePath('/about/')).toBe('/about/');
    expect(normalisePath('/')).toBe('/');
  });
});

describe('ariaCurrentFor', () => {
  it('returns "page" for the current page, with or without a trailing slash', () => {
    expect(ariaCurrentFor('/work/', '/work/')).toBe('page');
    expect(ariaCurrentFor('/work/', '/work')).toBe('page');
  });

  it('returns "true" for pages inside the link section', () => {
    expect(ariaCurrentFor('/work/', '/work/some-item/')).toBe('true');
  });

  it('returns undefined for unrelated pages and never marks home as an ancestor', () => {
    expect(ariaCurrentFor('/work/', '/about/')).toBeUndefined();
    expect(ariaCurrentFor('/work/', '/workshop/')).toBeUndefined();
    expect(ariaCurrentFor('/', '/about/')).toBeUndefined();
  });
});
