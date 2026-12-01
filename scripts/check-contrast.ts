/**
 * Verifies WCAG 2.2 AA contrast for the colour tokens in src/styles/tokens.css.
 *
 * Reads each `[data-theme='…']` block, resolves the opaque hex custom
 * properties (shadcn-style names such as `--foreground`, `--primary`), and
 * checks every foreground/background pairing the UI relies on.
 * Exits non-zero if any pair falls below its required ratio.
 *
 * Run with: npm run check:contrast
 */
import { readFile } from 'node:fs/promises';

const TOKENS_PATH = new URL('../src/styles/tokens.css', import.meta.url);

/** WCAG 2.2: 1.4.3 (text) and 1.4.11 (non-text UI components and focus indicators). */
const TEXT = 4.5;
const NON_TEXT = 3;

interface Pair {
  fg: string;
  bg: string;
  min: number;
  use: string;
}

/** Every surface text can sit on. */
const SURFACES = ['background', 'card', 'popover', 'secondary', 'muted'] as const;

const PAIRS: readonly Pair[] = [
  ...SURFACES.flatMap((bg): Pair[] => [
    { fg: 'foreground', bg, min: TEXT, use: 'body text' },
    { fg: 'muted-foreground', bg, min: TEXT, use: 'secondary text' },
    { fg: 'primary', bg, min: TEXT, use: 'link text' },
    { fg: 'primary-strong', bg, min: TEXT, use: 'link hover text' },
    { fg: 'destructive', bg, min: TEXT, use: 'error text' },
    { fg: 'ring', bg, min: NON_TEXT, use: 'focus ring' },
    { fg: 'input', bg, min: NON_TEXT, use: 'control boundary' },
  ]),
  { fg: 'card-foreground', bg: 'card', min: TEXT, use: 'card text' },
  { fg: 'popover-foreground', bg: 'popover', min: TEXT, use: 'popover text' },
  { fg: 'secondary-foreground', bg: 'secondary', min: TEXT, use: 'secondary button text' },
  { fg: 'primary-foreground', bg: 'primary', min: TEXT, use: 'primary button text' },
  { fg: 'primary-foreground', bg: 'primary-strong', min: TEXT, use: 'primary button hover' },
];

type Rgb = readonly [number, number, number];

function parseHex(hex: string): Rgb | null {
  const match = /^#([0-9a-f]{6})$/i.exec(hex);
  const digits = match?.[1];
  if (digits === undefined) return null;
  const n = Number.parseInt(digits, 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function luminance([r, g, b]: Rgb): number {
  const channel = (c: number): number => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrast(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function parseThemes(css: string): Map<string, Map<string, string>> {
  const themes = new Map<string, Map<string, string>>();
  const blockRe = /\[data-theme='([a-z]+)'\]\s*\{([^}]*)\}/g;
  for (const [, name, body] of css.matchAll(blockRe)) {
    if (name === undefined || body === undefined) continue;
    const tokens = new Map<string, string>();
    for (const [, key, value] of body.matchAll(/--([a-z-]+):\s*(#[0-9a-f]+)\s*;/gi)) {
      if (key !== undefined && value !== undefined) tokens.set(key, value);
    }
    themes.set(name, tokens);
  }
  return themes;
}

const css = await readFile(TOKENS_PATH, 'utf8');
const themes = parseThemes(css);

if (themes.size === 0) {
  console.error('No [data-theme] blocks found in tokens.css.');
  process.exit(1);
}

let failures = 0;

for (const [theme, tokens] of themes) {
  console.log(`\n${theme} theme`);
  for (const { fg, bg, min, use } of PAIRS) {
    const fgHex = tokens.get(fg);
    const bgHex = tokens.get(bg);
    const fgRgb = fgHex === undefined ? null : parseHex(fgHex);
    const bgRgb = bgHex === undefined ? null : parseHex(bgHex);
    const label = `${fg} on ${bg}`.padEnd(34);

    if (fgRgb === null || bgRgb === null) {
      console.log(`  FAIL ${label} missing or non-opaque token`);
      failures += 1;
      continue;
    }

    const ratio = contrast(fgRgb, bgRgb);
    const ok = ratio >= min;
    if (!ok) failures += 1;
    console.log(
      `  ${ok ? 'pass' : 'FAIL'} ${label} ${ratio.toFixed(2).padStart(5)} : 1  (min ${String(min)}, ${use})`,
    );
  }
}

if (failures > 0) {
  console.error(`\n${String(failures)} contrast check(s) failed.`);
  process.exit(1);
}
console.log('\nAll contrast checks passed.');
