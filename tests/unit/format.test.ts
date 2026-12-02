import { describe, expect, it } from 'vitest';
import {
  displayUrl,
  formatAttribution,
  formatOwnership,
  formatPeriod,
  formatYearMonth,
  periodBounds,
} from '@/lib/format';

describe('formatYearMonth', () => {
  it.each([
    ['2024-01', 'Jan 2024'],
    ['2019-09', 'Sep 2019'],
    ['2030-12', 'Dec 2030'],
  ])('formats %s as %s', (input, expected) => {
    expect(formatYearMonth(input)).toBe(expected);
  });

  it.each(['2024-13', '2024', 'not-a-date'])('throws on %s', (input) => {
    expect(() => formatYearMonth(input)).toThrow(RangeError);
  });
});

describe('periodBounds', () => {
  it('gives labels and datetime values for a closed period', () => {
    expect(periodBounds({ start: '2018-06', end: '2021-12' })).toEqual({
      start: { label: 'Jun 2018', datetime: '2018-06' },
      end: { label: 'Dec 2021', datetime: '2021-12' },
    });
  });

  it('labels an ongoing period as Present, without a datetime', () => {
    expect(periodBounds({ start: '2022-01' }).end).toEqual({ label: 'Present' });
  });
});

describe('formatPeriod', () => {
  it('joins both ends with an en dash', () => {
    expect(formatPeriod({ start: '2022-01' })).toBe('Jan 2022 – Present');
    expect(formatPeriod({ start: '2020-01', end: '2021-06' })).toBe('Jan 2020 – Jun 2021');
  });
});

describe('displayUrl', () => {
  it.each([
    ['mailto:someone@example.com', 'someone@example.com'],
    ['https://www.example.com/in/someone/', 'example.com/in/someone'],
    ['https://example.com/someone', 'example.com/someone'],
    ['https://example.com/', 'example.com'],
  ])('shows %s as %s', (input, expected) => {
    expect(displayUrl(input)).toBe(expected);
  });
});

describe('formatOwnership', () => {
  it('combines roles into one sentence-case phrase', () => {
    expect(formatOwnership(['contributor'])).toBe('Contributor');
    expect(formatOwnership(['backend-owner', 'integrator'])).toBe('Backend owner and integrator');
    expect(formatOwnership(['technical-lead', 'delivery-owner', 'ai-assisted'])).toBe(
      'Technical lead, delivery owner and AI-assisted developer',
    );
  });

  it('keeps the capitals of a leading proper noun', () => {
    expect(formatOwnership(['ai-assisted'])).toBe('AI-assisted developer');
  });
});

describe('formatAttribution', () => {
  it('adds organisation and client only when set', () => {
    expect(formatAttribution({ ownership: ['contributor'] })).toBe('Contributor');
    expect(formatAttribution({ ownership: ['contributor'], organisation: 'Org' })).toBe(
      'Contributor at Org',
    );
    expect(
      formatAttribution({ ownership: ['backend-owner'], organisation: 'Org', client: 'Client' }),
    ).toBe('Backend owner at Org, for Client');
  });
});
