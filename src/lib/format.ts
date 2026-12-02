/**
 * Display formatting for content values. Pure functions, unit-tested.
 *
 * Month names come from a fixed table rather than `Intl`, so output does not
 * vary with the build machine's ICU data (en-GB "Sept" vs "Sep", for example).
 */
import type { Ownership, Period, WorkArrangement, YearMonth } from '@/lib/content/types';

const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/** `2024-03` → `Mar 2024`. Input is validated by the content schema. */
export function formatYearMonth(value: YearMonth): string {
  const [year, month] = value.split('-');
  const name = MONTHS[Number(month) - 1];
  if (year === undefined || name === undefined) {
    throw new RangeError(`Expected a YYYY-MM date, got "${value}".`);
  }
  return `${name} ${year}`;
}

export interface PeriodBound {
  /** Visible text: `Mar 2024`, or `Present` for an ongoing period's end. */
  label: string;
  /** Machine-readable value for `<time datetime>`; absent for `Present`. */
  datetime?: YearMonth | undefined;
}

/** Both ends of a period, ready for `<time>` elements. */
export function periodBounds(period: Period): { start: PeriodBound; end: PeriodBound } {
  return {
    start: { label: formatYearMonth(period.start), datetime: period.start },
    end:
      period.end === undefined
        ? { label: 'Present' }
        : { label: formatYearMonth(period.end), datetime: period.end },
  };
}

/** `Mar 2024 – Present`. For plain-text contexts such as meta descriptions. */
export function formatPeriod(period: Period): string {
  const { start, end } = periodBounds(period);
  return `${start.label} – ${end.label}`;
}

/** Wording mirrors the definitions of `ownership` in src/lib/content/fields.ts. */
export const OWNERSHIP_LABELS: Readonly<Record<Ownership, string>> = {
  sole: 'Built individually',
  lead: 'Led within a team',
  contributor: 'Team contributor',
};

export const ARRANGEMENT_LABELS: Readonly<Record<WorkArrangement, string>> = {
  'on-site': 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
};

/**
 * Human-readable form of a contact URL: the address for `mailto:`, otherwise
 * host and path without the scheme, `www.`, or a trailing slash.
 */
export function displayUrl(href: string): string {
  if (href.startsWith('mailto:')) return href.slice('mailto:'.length);
  const url = new URL(href);
  const host = url.hostname.replace(/^www\./, '');
  const path = url.pathname.replace(/\/$/, '');
  return `${host}${path}`;
}
