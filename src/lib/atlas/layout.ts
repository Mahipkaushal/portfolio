/**
 * Deterministic layout for the atlas map (ADR 0003, ADR 0011).
 *
 * - Domains that share projects sit on an oval. Their order around it is
 *   chosen to minimise line crossings, then line length, so connected domains
 *   sit close together. Ties keep atlas order, and the first domain stays at
 *   the top.
 * - Domains with no shared projects sit in a captioned row beneath, instead of
 *   being joined by lines the evidence doesn't support.
 * - Labels sit beside their node facing outwards, or above or below at the
 *   top and bottom. Every label's box is recorded so overlaps can be tested.
 *
 * No physics or randomness: the same graph always gives the same picture.
 * Coordinates are SVG user units; the viewBox is fitted to the content and
 * sized for a column of about 800px, so labels render near their nominal size
 * on desktop.
 */
import type { AtlasEdge, AtlasGraph, AtlasNode } from './graph';

/** Above this many domains the map is not drawn; the cards carry the atlas alone. */
export const MAX_MAP_NODES = 40;

export const NODE_RADIUS = 18;
/** Label font size in user units. */
export const LABEL_FONT_SIZE = 16;
/** Caption above the row of domains without shared projects. */
export const STANDALONE_CAPTION = 'No shared projects with other domains';

const LINE_HEIGHT = 19;
/** Approximate advance width of one label character. */
const CHAR_WIDTH = 0.56 * LABEL_FONT_SIZE;
const MAX_LABEL_CHARS = 18;
/** Arc length between neighbouring nodes on the oval. */
const NODE_SPACING = 120;
const MIN_RADIUS_X = 210;
/** Oval height as a fraction of its width. */
const OVAL_ASPECT = 0.66;
const LABEL_GAP = 10;
/** Nodes this close to the top or bottom (|cos| of their angle) get a centred label. */
const VERTICAL_LABEL_ZONE = 0.12;
/** Edge curvature: 0 draws straight chords, 1 bends edges through the centre. */
const EDGE_BEND = 0.4;
/** Minimum width of one column in the standalone row. */
const STANDALONE_COLUMN = 150;
const MAX_STANDALONE_COLUMNS = 6;
/** Widest the standalone row may grow, so the map keeps its label size. */
const MAX_ROW_WIDTH = 840;
/** Space between the oval (with its labels) and the divider above the standalone row. */
const STANDALONE_GAP = 40;
const MARGIN = 12;
/** Up to this many oval nodes, the ordering search is exhaustive. */
const EXHAUSTIVE_LIMIT = 9;

export type LabelAnchor = 'start' | 'middle' | 'end';

export interface LabelLine {
  text: string;
  y: number;
}

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MapNode extends AtlasNode {
  x: number;
  y: number;
  /** Whether the node sits in the row of domains without shared projects. */
  standalone: boolean;
  label: { x: number; anchor: LabelAnchor; lines: readonly LabelLine[]; box: Box };
  /** Where a tooltip for this node opens, so it stays inside the map. */
  tooltip: 'above' | 'below';
}

export interface MapEdge extends AtlasEdge {
  /** SVG path data. */
  d: string;
}

export interface AtlasLayout {
  /** viewBox origin and size. */
  box: Box;
  viewBox: string;
  nodes: readonly MapNode[];
  edges: readonly MapEdge[];
  /** Caption above the standalone row, when the map has both groups. */
  caption: { x: number; y: number; text: string } | null;
  /** Rule separating the oval from the standalone row, when the map has both. */
  divider: { x1: number; x2: number; y: number } | null;
}

/** One decimal place, and never `-0`, so output is stable and compact. */
const round = (value: number): number => {
  const rounded = Math.round(value * 10) / 10;
  return Object.is(rounded, -0) ? 0 : rounded;
};

/**
 * Greedy word wrap. Words longer than `maxChars` keep a line to themselves
 * rather than being broken.
 */
export function wrapLabel(text: string, maxChars = MAX_LABEL_CHARS): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (current === '') current = word;
    else if (current.length + 1 + word.length <= maxChars) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  if (current !== '') lines.push(current);
  return lines;
}

// ---------------------------------------------------------------- ordering

type Pair = readonly [number, number];

/** Crossing chords when node `i` sits at `positions[i]` around a circle. */
export function countCrossings(positions: readonly number[], pairs: readonly Pair[]): number {
  let crossings = 0;
  for (const [i, [a, b]] of pairs.entries()) {
    const pa = positions[a] ?? 0;
    const pb = positions[b] ?? 0;
    const lo = Math.min(pa, pb);
    const hi = Math.max(pa, pb);
    for (const [c, d] of pairs.slice(i + 1)) {
      if (c === a || c === b || d === a || d === b) continue;
      const pc = positions[c] ?? 0;
      const pd = positions[d] ?? 0;
      if (pc > lo && pc < hi !== (pd > lo && pd < hi)) crossings++;
    }
  }
  return crossings;
}

/** `order` with the entries at `i` and `j` exchanged. */
const swapped = (order: readonly number[], i: number, j: number): number[] =>
  order.map((value, k) => (k === i ? (order[j] ?? value) : k === j ? (order[i] ?? value) : value));

function score(order: readonly number[], pairs: readonly Pair[]): number {
  const n = order.length;
  const positions: number[] = [];
  order.forEach((node, position) => {
    positions[node] = position;
  });
  let length = 0;
  for (const [a, b] of pairs) {
    const gap = Math.abs((positions[a] ?? 0) - (positions[b] ?? 0));
    length += Math.min(gap, n - gap);
  }
  return countCrossings(positions, pairs) * 1000 + length;
}

/**
 * Order nodes `0..n-1` around the oval, keeping node 0 first (at the top).
 * Up to EXHAUSTIVE_LIMIT nodes, every order is tried; beyond that, pairwise
 * swaps improve atlas order until nothing helps. The first best order found
 * wins, so the result is deterministic.
 */
export function orderRing(n: number, pairs: readonly Pair[]): number[] {
  const identity = Array.from({ length: n }, (_, i) => i);
  if (n <= 3) return identity;

  let best = identity;
  let bestScore = score(identity, pairs);

  if (n <= EXHAUSTIVE_LIMIT) {
    const used = new Array<boolean>(n).fill(false);
    used[0] = true;
    const current = [0];
    const visit = (): void => {
      if (current.length === n) {
        const s = score(current, pairs);
        if (s < bestScore) {
          bestScore = s;
          best = [...current];
        }
        return;
      }
      for (let node = 1; node < n; node++) {
        if (used[node]) continue;
        used[node] = true;
        current.push(node);
        visit();
        current.pop();
        used[node] = false;
      }
    };
    visit();
    return best;
  }

  let improved = true;
  for (let pass = 0; improved && pass < 50; pass++) {
    improved = false;
    for (let i = 1; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const candidate = swapped(best, i, j);
        const s = score(candidate, pairs);
        if (s < bestScore) {
          best = candidate;
          bestScore = s;
          improved = true;
        }
      }
    }
  }
  return best;
}

// ---------------------------------------------------------------- labels

type PlacedLabel = MapNode['label'];

/** Label lines and box, from a function giving each line's centre. */
function makeLabel(
  words: readonly string[],
  x: number,
  anchor: LabelAnchor,
  lineY: (i: number) => number,
): PlacedLabel {
  const width = Math.max(...words.map((w) => w.length)) * CHAR_WIDTH;
  const left = anchor === 'start' ? x : anchor === 'end' ? x - width : x - width / 2;
  return {
    x: round(x),
    anchor,
    lines: words.map((text, i) => ({ text, y: round(lineY(i)) })),
    box: {
      x: round(left),
      y: round(lineY(0) - LINE_HEIGHT / 2),
      width: round(width),
      height: words.length * LINE_HEIGHT,
    },
  };
}

function labelBelow(words: readonly string[], node: { x: number; y: number }): PlacedLabel {
  const offset = NODE_RADIUS + LABEL_GAP;
  return makeLabel(words, node.x, 'middle', (i) => node.y + offset + (i + 0.5) * LINE_HEIGHT);
}

/** Beside an oval node facing outwards, or above/below at the top and bottom. */
function ovalLabel(title: string, node: { x: number; y: number }, angle: number): PlacedLabel {
  const words = wrapLabel(title);
  const count = words.length;
  const cos = Math.cos(angle);
  const offset = NODE_RADIUS + LABEL_GAP;
  if (Math.abs(cos) > VERTICAL_LABEL_ZONE) {
    const x = node.x + (cos > 0 ? offset : -offset);
    return makeLabel(
      words,
      x,
      cos > 0 ? 'start' : 'end',
      (i) => node.y + (i - (count - 1) / 2) * LINE_HEIGHT,
    );
  }
  if (Math.sin(angle) < 0) {
    return makeLabel(
      words,
      node.x,
      'middle',
      (i) => node.y - offset - (count - 0.5 - i) * LINE_HEIGHT,
    );
  }
  return labelBelow(words, node);
}

// ---------------------------------------------------------------- layout

function union(a: Box | null, b: Box): Box {
  if (a === null) return b;
  const x = Math.min(a.x, b.x);
  const y = Math.min(a.y, b.y);
  return {
    x,
    y,
    width: Math.max(a.x + a.width, b.x + b.width) - x,
    height: Math.max(a.y + a.height, b.y + b.height) - y,
  };
}

const nodeBox = (x: number, y: number): Box => ({
  x: x - NODE_RADIUS,
  y: y - NODE_RADIUS,
  width: NODE_RADIUS * 2,
  height: NODE_RADIUS * 2,
});

/** Lay out the atlas, or return `null` when there is nothing to draw or too much. */
export function layoutAtlas(graph: AtlasGraph): AtlasLayout | null {
  const total = graph.nodes.length;
  if (total === 0 || total > MAX_MAP_NODES) return null;

  const connected = graph.nodes.filter((node) => node.related.length > 0);
  const standalone = graph.nodes.filter((node) => node.related.length === 0);
  const placed = new Map<string, MapNode>();
  let bounds: Box | null = null;

  // ---- Oval of domains that share projects ----
  if (connected.length > 0) {
    const indexOf = new Map(connected.map((node, i) => [node.slug, i]));
    const pairs = graph.edges.flatMap((edge): Pair[] => {
      const a = indexOf.get(edge.source);
      const b = indexOf.get(edge.target);
      return a === undefined || b === undefined ? [] : [[a, b]];
    });
    const n = connected.length;
    const order = orderRing(n, pairs);
    const rx = Math.max(MIN_RADIUS_X, (n * NODE_SPACING) / (2 * Math.PI));
    const ry = rx * OVAL_ASPECT;

    for (const [position, nodeIndex] of order.entries()) {
      const node = connected[nodeIndex];
      if (node === undefined) continue;
      const angle = -Math.PI / 2 + (2 * Math.PI * position) / n;
      const x = round(rx * Math.cos(angle));
      const y = round(ry * Math.sin(angle));
      const label = ovalLabel(node.title, { x, y }, angle);
      bounds = union(union(bounds, nodeBox(x, y)), label.box);
      placed.set(node.slug, {
        ...node,
        x,
        y,
        standalone: false,
        label,
        tooltip: y < 0 ? 'below' : 'above',
      });
    }
  }

  // ---- Row(s) of domains without shared projects ----
  // Below the oval, after a divider and a caption, in balanced rows: as few
  // rows as fit, with the domains split evenly between them.
  let caption: AtlasLayout['caption'] = null;
  let divider: AtlasLayout['divider'] = null;
  if (standalone.length > 0) {
    const oval = bounds;
    const centreX = oval === null ? 0 : oval.x + oval.width / 2;
    // The row may extend beyond the oval, up to MAX_ROW_WIDTH, to keep it to one line.
    const wanted = Math.min(standalone.length, MAX_STANDALONE_COLUMNS) * STANDALONE_COLUMN;
    const available = Math.max(
      oval?.width ?? 0,
      Math.min(wanted, MAX_ROW_WIDTH),
      STANDALONE_COLUMN,
    );
    const maxColumns = Math.max(1, Math.floor(available / STANDALONE_COLUMN));
    const rows = Math.ceil(standalone.length / Math.min(maxColumns, MAX_STANDALONE_COLUMNS));
    const columns = Math.ceil(standalone.length / rows);
    const columnWidth = Math.max(
      STANDALONE_COLUMN,
      Math.min(available / columns, STANDALONE_COLUMN * 1.4),
    );
    const maxChars = Math.min(MAX_LABEL_CHARS, Math.floor((columnWidth - 16) / CHAR_WIDTH));
    const rowHeight = NODE_RADIUS * 2 + LABEL_GAP + 3 * LINE_HEIGHT + 20;

    let top = 0;
    if (oval !== null) {
      const dividerY = oval.y + oval.height + STANDALONE_GAP;
      const halfWidth = Math.max(oval.width, columns * columnWidth) / 2;
      divider = {
        x1: round(centreX - halfWidth),
        x2: round(centreX + halfWidth),
        y: round(dividerY),
      };
      const captionY = dividerY + LINE_HEIGHT * 1.5;
      caption = { x: round(centreX), y: round(captionY), text: STANDALONE_CAPTION };
      bounds = union(bounds, {
        x: centreX - halfWidth,
        y: dividerY,
        width: halfWidth * 2,
        height: captionY - dividerY + LINE_HEIGHT / 2,
      });
      top = captionY + LINE_HEIGHT + NODE_RADIUS + 16;
    }

    for (const [i, node] of standalone.entries()) {
      const row = Math.floor(i / columns);
      const inRow = Math.min(columns, standalone.length - row * columns);
      const column = i % columns;
      const x = round(centreX + (column - (inRow - 1) / 2) * columnWidth);
      const y = round(top + row * rowHeight);
      const label = labelBelow(wrapLabel(node.title, maxChars), { x, y });
      bounds = union(union(bounds, nodeBox(x, y)), label.box);
      placed.set(node.slug, { ...node, x, y, standalone: true, label, tooltip: 'above' });
    }
  }

  // Nodes in atlas order, so DOM and tab order follow the numbering.
  const nodes = graph.nodes.flatMap((node) => placed.get(node.slug) ?? []);
  const edges = graph.edges.flatMap((edge): MapEdge[] => {
    const a = placed.get(edge.source);
    const b = placed.get(edge.target);
    if (a === undefined || b === undefined) return [];
    const cx = round(((a.x + b.x) / 2) * (1 - EDGE_BEND));
    const cy = round(((a.y + b.y) / 2) * (1 - EDGE_BEND));
    const d = `M${String(a.x)} ${String(a.y)}Q${String(cx)} ${String(cy)} ${String(b.x)} ${String(b.y)}`;
    return [{ ...edge, d }];
  });

  const content = bounds ?? nodeBox(0, 0);
  const x0 = Math.floor(content.x - MARGIN);
  const y0 = Math.floor(content.y - MARGIN);
  const box = {
    x: x0,
    y: y0,
    width: Math.ceil(content.x + content.width + MARGIN) - x0,
    height: Math.ceil(content.y + content.height + MARGIN) - y0,
  };

  return {
    box,
    viewBox: `${String(box.x)} ${String(box.y)} ${String(box.width)} ${String(box.height)}`,
    nodes,
    edges,
    caption,
    divider,
  };
}
