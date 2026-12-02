/**
 * Highlighting for the atlas map, as CSS generated from the graph:
 *
 * - Hover or keyboard focus on a domain shows its tooltip, emphasises its
 *   connections, and fades unrelated domains and connections.
 * - A selected domain (`data-selected="<slug>"` on the scope element, set by
 *   the explorer script) keeps its connections emphasised and the rest faded.
 *   Hovering another domain temporarily takes over.
 *
 * Hover and focus need no JavaScript: the rules use `:has()`, and without it
 * the map simply doesn't highlight. The markup contract (see AtlasMap.astro):
 * - each node:    `data-node="<slug>"`, `data-near="<connected slugs>"`
 * - each edge:    `data-edge`, `data-ends="<source> <target>"`
 * - each tooltip: `data-tooltip="<slug>"`, hidden by default
 */
import { SLUG_PATTERN } from '@/lib/content/fields';
import type { AtlasGraph } from './graph';

/** Opacity of domains and connections not connected to the active domain. */
export const FADED_OPACITY = 0.25;

export function atlasHighlightCss(graph: AtlasGraph, scope: string): string {
  return graph.nodes
    .map(({ slug }) => {
      // Slugs are validated content, but never interpolate unchecked text into CSS.
      if (!SLUG_PATTERN.test(slug)) throw new Error(`Invalid atlas slug: ${JSON.stringify(slug)}`);
      const unrelated = `:is([data-edge]:not([data-ends~="${slug}"]), [data-node]:not([data-node="${slug}"], [data-near~="${slug}"]))`;
      const own = `[data-edge][data-ends~="${slug}"]`;
      const hovered = `${scope}:has([data-node="${slug}"]:is(:hover, :focus-visible))`;
      const selected = `${scope}[data-selected="${slug}"]`;
      return [
        `${selected} ${unrelated}, ${hovered} ${unrelated} { opacity: ${String(FADED_OPACITY)}; }`,
        `${selected} ${own}, ${hovered} ${own} { stroke: var(--primary); stroke-opacity: 1; }`,
        // Hover takes over from a selection: un-fade the hovered neighbourhood.
        `${hovered} :is([data-node="${slug}"], [data-near~="${slug}"], ${own}) { opacity: 1; }`,
        // The selection panel already shows the selected domain; no tooltip for it.
        `${scope}:not([data-selected="${slug}"]):has([data-node="${slug}"]:is(:hover, :focus-visible)) [data-tooltip="${slug}"] { display: block; }`,
      ].join('\n');
    })
    .join('\n');
}
