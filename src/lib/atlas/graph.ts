/**
 * The Engineering Atlas as a graph: one node per visible domain, and an edge
 * between two domains when a work item connects them (one as its primary
 * domain, the other as a secondary domain). Built from content data by pure
 * functions, so the map, the explorer, the cards, and the tests share one
 * definition.
 *
 * Shared projects are the only source of relationships: every edge carries
 * the projects that justify it, and nothing else creates one.
 *
 * Ordering is deterministic: nodes follow domain `order`, then title (the
 * content provider's order); edges follow their nodes; projects follow the
 * provider's work order. The same content always produces the same atlas.
 */
import type { SitePath } from '@/config/site';
import { sortDomains } from '@/lib/content/provider';
import type { Domain, WorkItem } from '@/lib/content/types';

/** A project as the atlas shows it. */
export interface AtlasProject {
  slug: string;
  title: string;
}

export interface AtlasNode {
  /** Stable identifier: the domain slug. */
  slug: string;
  title: string;
  summary: string;
  /** The domain's page. */
  href: SitePath;
  /** 1-based position in atlas order, shown as `01`, `02`, ... */
  index: number;
  /** Connected domains, in atlas order. Symmetric. */
  related: readonly string[];
  /** Visible work items with this as their primary domain. */
  primaryWork: readonly AtlasProject[];
  /** Visible work items with this as a secondary domain. */
  secondaryWork: readonly AtlasProject[];
}

export interface AtlasEdge {
  /** `<source>--<target>`, stable across builds. */
  id: string;
  /** The endpoint that comes first in atlas order. */
  source: string;
  target: string;
  /** Work items that connect the two domains; never empty. */
  projects: readonly AtlasProject[];
}

export interface AtlasGraph {
  nodes: readonly AtlasNode[];
  edges: readonly AtlasEdge[];
}

/** URL of a domain's page. */
export function domainPath(slug: string): SitePath {
  return `/domains/${slug}/`;
}

/** Fragment of a domain's card on the atlas page, without the `#`. */
export function domainAnchor(slug: string): string {
  return `domain-${slug}`;
}

/** Work items whose primary domain is `slug`, and those that list it as secondary. */
export function workInDomain(
  work: readonly WorkItem[],
  slug: string,
): { primary: WorkItem[]; secondary: WorkItem[] } {
  return {
    primary: work.filter((item) => item.primaryDomainSlug === slug),
    secondary: work.filter((item) => item.secondaryDomainSlugs.includes(slug)),
  };
}

const toProject = ({ slug, title }: WorkItem): AtlasProject => ({ slug, title });

/**
 * Build the atlas from visible domains and work items. References to domains
 * that are not visible (for example drafts in a production build) and
 * self-references are ignored.
 */
export function buildAtlasGraph(domains: readonly Domain[], work: readonly WorkItem[]): AtlasGraph {
  const ordered = sortDomains(domains);
  const position = new Map(ordered.map((domain, i) => [domain.slug, i]));

  // Pair key with endpoints in atlas order, so A–B and B–A are one edge.
  const pairs = new Map<string, { source: string; target: string; projects: AtlasProject[] }>();
  const connect = (a: string, b: string, project: AtlasProject): void => {
    const pa = position.get(a);
    const pb = position.get(b);
    if (pa === undefined || pb === undefined || a === b) return;
    const [source, target] = pa < pb ? [a, b] : [b, a];
    const id = `${source}--${target}`;
    const pair = pairs.get(id) ?? { source, target, projects: [] };
    if (!pair.projects.some((p) => p.slug === project.slug)) pair.projects.push(project);
    pairs.set(id, pair);
  };

  for (const item of work) {
    for (const secondary of item.secondaryDomainSlugs) {
      connect(item.primaryDomainSlug, secondary, toProject(item));
    }
  }

  const edges: AtlasEdge[] = [...pairs.entries()]
    .map(([id, pair]) => ({ id, ...pair }))
    .sort(
      (a, b) =>
        (position.get(a.source) ?? 0) - (position.get(b.source) ?? 0) ||
        (position.get(a.target) ?? 0) - (position.get(b.target) ?? 0),
    );

  const neighbours = new Map<string, string[]>(ordered.map((d) => [d.slug, []]));
  for (const edge of edges) {
    neighbours.get(edge.source)?.push(edge.target);
    neighbours.get(edge.target)?.push(edge.source);
  }

  const nodes = ordered.map((domain, i): AtlasNode => {
    const { primary, secondary } = workInDomain(work, domain.slug);
    return {
      slug: domain.slug,
      title: domain.title,
      summary: domain.summary,
      href: domainPath(domain.slug),
      index: i + 1,
      related: [...(neighbours.get(domain.slug) ?? [])].sort(
        (a, b) => (position.get(a) ?? 0) - (position.get(b) ?? 0),
      ),
      primaryWork: primary.map(toProject),
      secondaryWork: secondary.map(toProject),
    };
  });

  return { nodes, edges };
}

/** `01`, `02`, ... */
export function nodeNumber(node: Pick<AtlasNode, 'index'>): string {
  return String(node.index).padStart(2, '0');
}

const plural = (count: number, noun: string): string =>
  `${String(count)} ${noun}${count === 1 ? '' : 's'}`;

/**
 * Plain-language work counts for a node, e.g. `2 projects · 1 related`.
 * Empty when the domain has no visible work.
 */
export function describeWorkCounts(node: AtlasNode): string {
  const parts: string[] = [];
  if (node.primaryWork.length > 0) parts.push(plural(node.primaryWork.length, 'project'));
  if (node.secondaryWork.length > 0) parts.push(`${String(node.secondaryWork.length)} related`);
  return parts.join(' · ');
}

export interface AtlasStat {
  value: number;
  label: string;
  /** How the value is counted, shown to visitors. */
  definition: string;
}

/**
 * Overview figures for the atlas, each with the definition shown beside it.
 * Every work item has exactly one primary domain, so summing primary work
 * counts each project once.
 */
export function atlasStats(graph: AtlasGraph): AtlasStat[] {
  return [
    {
      value: graph.nodes.length,
      label: 'Domains',
      definition: 'Engineering domains in the atlas.',
    },
    {
      value: graph.nodes.reduce((sum, node) => sum + node.primaryWork.length, 0),
      label: 'Projects',
      definition: 'Each project counted once, under its primary domain.',
    },
    {
      value: graph.edges.length,
      label: 'Cross-domain connections',
      definition: 'Pairs of domains linked by a project that belongs to both.',
    },
  ];
}
