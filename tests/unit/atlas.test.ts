import { describe, expect, it } from 'vitest';
import {
  atlasStats,
  buildAtlasGraph,
  describeWorkCounts,
  domainAnchor,
  domainPath,
  nodeNumber,
  workInDomain,
  type AtlasGraph,
} from '@/lib/atlas/graph';
import { atlasHighlightCss } from '@/lib/atlas/highlight';
import {
  MAX_MAP_NODES,
  STANDALONE_CAPTION,
  countCrossings,
  layoutAtlas,
  orderRing,
  wrapLabel,
  type Box,
} from '@/lib/atlas/layout';
import { domain, workItem } from './content/builders';

describe('buildAtlasGraph', () => {
  const domains = [
    domain({ slug: 'c', order: 3 }),
    domain({ slug: 'a', order: 1 }),
    domain({ slug: 'b', order: 2 }),
    domain({ slug: 'd', order: 4 }),
    domain({ slug: 'e', order: 5 }),
  ];
  const work = [
    workItem({ slug: 'w1', title: 'One', primaryDomainSlug: 'a', secondaryDomainSlugs: ['b'] }),
    workItem({ slug: 'w2', title: 'Two', primaryDomainSlug: 'b', secondaryDomainSlugs: ['a'] }),
    workItem({ slug: 'w3', title: 'Three', primaryDomainSlug: 'a', secondaryDomainSlugs: ['c'] }),
    workItem({ slug: 'w4', title: 'Four', primaryDomainSlug: 'e' }),
    // Ignored: a self-reference and a domain that isn't visible.
    workItem({ slug: 'w5', title: 'Five', primaryDomainSlug: 'd', secondaryDomainSlugs: ['d'] }),
    workItem({
      slug: 'w6',
      title: 'Six',
      primaryDomainSlug: 'd',
      secondaryDomainSlugs: ['hidden'],
    }),
  ];
  const graph = buildAtlasGraph(domains, work);

  it('orders nodes by atlas order and numbers them from 1', () => {
    expect(graph.nodes.map((n) => [n.slug, n.index, n.href])).toEqual([
      ['a', 1, '/domains/a/'],
      ['b', 2, '/domains/b/'],
      ['c', 3, '/domains/c/'],
      ['d', 4, '/domains/d/'],
      ['e', 5, '/domains/e/'],
    ]);
  });

  it('connects domains only through shared projects, merging both directions', () => {
    expect(graph.edges).toEqual([
      {
        id: 'a--b',
        source: 'a',
        target: 'b',
        projects: [
          { slug: 'w1', title: 'One' },
          { slug: 'w2', title: 'Two' },
        ],
      },
      { id: 'a--c', source: 'a', target: 'c', projects: [{ slug: 'w3', title: 'Three' }] },
    ]);
  });

  it('makes relationships symmetric, ignoring self and unknown references', () => {
    expect(Object.fromEntries(graph.nodes.map((n) => [n.slug, n.related]))).toEqual({
      a: ['b', 'c'],
      b: ['a'],
      c: ['a'],
      d: [],
      e: [],
    });
  });

  it('lists primary and secondary work per domain', () => {
    const a = graph.nodes[0];
    expect(a?.primaryWork.map((p) => p.title)).toEqual(['One', 'Three']);
    expect(a?.secondaryWork.map((p) => p.title)).toEqual(['Two']);
  });

  it('is deterministic whatever the input order', () => {
    expect(buildAtlasGraph([...domains].reverse(), work)).toEqual(graph);
  });

  it('handles no domains', () => {
    expect(buildAtlasGraph([], [])).toEqual({ nodes: [], edges: [] });
  });
});

describe('atlasStats', () => {
  it('counts domains, projects once each, and cross-domain connections', () => {
    const graph = buildAtlasGraph(
      [domain({ slug: 'a' }), domain({ slug: 'b', order: 1 }), domain({ slug: 'c', order: 2 })],
      [
        workItem({ slug: 'w1', primaryDomainSlug: 'a', secondaryDomainSlugs: ['b', 'c'] }),
        workItem({ slug: 'w2', primaryDomainSlug: 'b', secondaryDomainSlugs: ['a'] }),
        workItem({ slug: 'w3', primaryDomainSlug: 'c' }),
      ],
    );
    expect(atlasStats(graph).map(({ label, value }) => [label, value])).toEqual([
      ['Domains', 3],
      ['Projects', 3],
      ['Cross-domain connections', 2],
    ]);
  });
});

describe('workInDomain', () => {
  it('splits work into primary and secondary for a domain', () => {
    const work = [
      workItem({ slug: 'p', primaryDomainSlug: 'x' }),
      workItem({ slug: 's', primaryDomainSlug: 'y', secondaryDomainSlugs: ['x'] }),
      workItem({ slug: 'other', primaryDomainSlug: 'y' }),
    ];
    const { primary, secondary } = workInDomain(work, 'x');
    expect(primary.map((w) => w.slug)).toEqual(['p']);
    expect(secondary.map((w) => w.slug)).toEqual(['s']);
  });
});

describe('describeWorkCounts', () => {
  const project = { slug: 'p', title: 'P' };
  const [node] = buildAtlasGraph([domain({ slug: 'a' })], []).nodes;
  it.each([
    [0, 0, ''],
    [1, 0, '1 project'],
    [3, 1, '3 projects · 1 related'],
    [0, 2, '2 related'],
  ])('%i primary, %i secondary → %j', (primary, secondary, expected) => {
    if (node === undefined) throw new Error('missing node');
    expect(
      describeWorkCounts({
        ...node,
        primaryWork: Array<typeof project>(primary).fill(project),
        secondaryWork: Array<typeof project>(secondary).fill(project),
      }),
    ).toBe(expected);
  });
});

describe('paths and numbers', () => {
  it('builds the domain page URL, card anchor, and display number', () => {
    expect(domainPath('cloud')).toBe('/domains/cloud/');
    expect(domainAnchor('cloud')).toBe('domain-cloud');
    expect(nodeNumber({ index: 3 })).toBe('03');
  });
});

describe('wrapLabel', () => {
  it('wraps at word boundaries within the limit', () => {
    expect(wrapLabel('Cybersecurity and Risk Engineering', 18)).toEqual([
      'Cybersecurity and',
      'Risk Engineering',
    ]);
    expect(wrapLabel('MobilityTech', 18)).toEqual(['MobilityTech']);
  });

  it('keeps an over-long word whole', () => {
    expect(wrapLabel('Supercalifragilistic word', 10)).toEqual(['Supercalifragilistic', 'word']);
  });
});

describe('ring ordering', () => {
  it('counts crossing chords', () => {
    // Around a circle 0-1-2-3: chords 0–2 and 1–3 cross; 0–1 and 2–3 don't.
    expect(
      countCrossings(
        [0, 1, 2, 3],
        [
          [0, 2],
          [1, 3],
        ],
      ),
    ).toBe(1);
    expect(
      countCrossings(
        [0, 1, 2, 3],
        [
          [0, 1],
          [2, 3],
        ],
      ),
    ).toBe(0);
  });

  it('removes avoidable crossings, keeping the first node first', () => {
    const pairs = [
      [0, 2],
      [1, 3],
      [2, 4],
      [3, 5],
    ] as const;
    const order = orderRing(6, pairs);
    const positions: number[] = [];
    order.forEach((node, position) => {
      positions[node] = position;
    });
    expect(order[0]).toBe(0);
    expect(countCrossings(identityPositions(6), pairs)).toBeGreaterThan(0);
    expect(countCrossings(positions, pairs)).toBe(0);
  });

  it('is deterministic', () => {
    const pairs = [
      [0, 5],
      [1, 6],
      [2, 7],
      [3, 8],
    ] as const;
    expect(orderRing(9, pairs)).toEqual(orderRing(9, pairs));
  });
});

const identityPositions = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

/** A graph shaped like the real atlas: 8 connected domains, 5 without shared work. */
function realisticGraph(): AtlasGraph {
  const titles = [
    'Security and Risk Platform Engineering',
    'Applied Machine Assistance Systems',
    'Payments and Financial Systems',
    'Enterprise and Business Operations',
    'Transport Operations',
    'Health and Wellbeing Systems',
    'Creator and Community Platforms',
    'Marketing, Analytics and Growth',
    'Retail and Storefront Engineering',
    'Developer and Productivity Tools',
    'Startup and Venture Programmes',
    'Education and Assessment',
    'Search and Data Infrastructure',
  ];
  const slugs = titles.map((_, i) => `d-${String(i + 1)}`);
  const links: [number, number][] = [
    [1, 2],
    [1, 3],
    [2, 3],
    [2, 4],
    [3, 5],
    [3, 8],
    [4, 5],
    [4, 6],
    [4, 8],
    [2, 10],
  ];
  return buildAtlasGraph(
    titles.map((title, i) => domain({ slug: slugs[i] ?? '', title, order: i })),
    links.map(([a, b], i) =>
      workItem({
        slug: `w-${String(i)}`,
        primaryDomainSlug: slugs[a - 1] ?? '',
        secondaryDomainSlugs: [slugs[b - 1] ?? ''],
      }),
    ),
  );
}

const overlaps = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe('layoutAtlas', () => {
  /** A chain of domains, each sharing a project with the next when `connect`. */
  const graphOf = (count: number, connect: boolean): AtlasGraph =>
    buildAtlasGraph(
      Array.from({ length: count }, (_, i) =>
        domain({ slug: `d-${String(i)}`, title: `Domain number ${String(i)}`, order: i }),
      ),
      connect
        ? Array.from({ length: Math.max(0, count - 1) }, (_, i) =>
            workItem({
              slug: `w-${String(i)}`,
              primaryDomainSlug: `d-${String(i)}`,
              secondaryDomainSlugs: [`d-${String(i + 1)}`],
            }),
          )
        : [],
    );

  it('draws nothing for an empty or oversized atlas', () => {
    expect(layoutAtlas(graphOf(0, true))).toBeNull();
    expect(layoutAtlas(graphOf(MAX_MAP_NODES + 1, true))).toBeNull();
    expect(layoutAtlas(graphOf(MAX_MAP_NODES, true))).not.toBeNull();
  });

  it('puts connected domains on the oval and the rest in a captioned row', () => {
    const layout = layoutAtlas(realisticGraph());
    if (layout === null) throw new Error('expected a layout');
    const standalone = layout.nodes.filter((n) => n.standalone).map((n) => n.slug);
    expect(standalone).toEqual(['d-7', 'd-9', 'd-11', 'd-12', 'd-13']);
    expect(layout.caption?.text).toBe(STANDALONE_CAPTION);
    const ovalBottom = Math.max(...layout.nodes.filter((n) => !n.standalone).map((n) => n.y));
    for (const node of layout.nodes.filter((n) => n.standalone)) {
      expect(node.y).toBeGreaterThan(ovalBottom);
      expect(node.tooltip).toBe('above');
    }
    // The first domain stays at the top of the oval.
    expect(layout.nodes[0]).toMatchObject({ x: 0, standalone: false, label: { anchor: 'middle' } });
  });

  it('has no caption when no domain shares projects', () => {
    const layout = layoutAtlas(graphOf(3, false));
    expect(layout?.caption).toBeNull();
    expect(layout?.nodes.every((n) => n.standalone)).toBe(true);
  });

  it('keeps labels and nodes from overlapping', () => {
    const layout = layoutAtlas(realisticGraph());
    if (layout === null) throw new Error('expected a layout');
    const boxes = layout.nodes.flatMap((node) => [
      { owner: node.slug, box: node.label.box },
      { owner: node.slug, box: { x: node.x - 18, y: node.y - 18, width: 36, height: 36 } },
    ]);
    for (const [i, a] of boxes.entries()) {
      for (const b of boxes.slice(i + 1)) {
        if (a.owner === b.owner) continue;
        expect(overlaps(a.box, b.box), `${a.owner} overlaps ${b.owner}`).toBe(false);
      }
    }
  });

  it('fits the viewBox around every node and label', () => {
    const layout = layoutAtlas(realisticGraph());
    if (layout === null) throw new Error('expected a layout');
    const { box } = layout;
    for (const node of layout.nodes) {
      const label = node.label.box;
      expect(label.x).toBeGreaterThanOrEqual(box.x);
      expect(label.y).toBeGreaterThanOrEqual(box.y);
      expect(label.x + label.width).toBeLessThanOrEqual(box.x + box.width);
      expect(label.y + label.height).toBeLessThanOrEqual(box.y + box.height);
    }
    // Sized for a column of about 800px, so labels render near full size.
    expect(box.width).toBeLessThanOrEqual(900);
  });

  it('draws each edge as a curve between its endpoints', () => {
    const layout = layoutAtlas(realisticGraph());
    const edge = layout?.edges[0];
    const a = layout?.nodes.find((n) => n.slug === edge?.source);
    const b = layout?.nodes.find((n) => n.slug === edge?.target);
    expect(edge?.d.startsWith(`M${String(a?.x)} ${String(a?.y)}Q`)).toBe(true);
    expect(edge?.d.endsWith(` ${String(b?.x)} ${String(b?.y)}`)).toBe(true);
  });

  it('is identical between runs', () => {
    expect(layoutAtlas(realisticGraph())).toEqual(layoutAtlas(realisticGraph()));
  });
});

describe('atlasHighlightCss', () => {
  const graph = buildAtlasGraph(
    [domain({ slug: 'd-0' }), domain({ slug: 'd-1', order: 1 })],
    [workItem({ slug: 'w', primaryDomainSlug: 'd-0', secondaryDomainSlugs: ['d-1'] })],
  );
  const css = atlasHighlightCss(graph, '#map');

  it('fades unrelated domains on hover, focus, or selection', () => {
    expect(css).toContain(
      '#map[data-selected="d-0"] :is([data-edge]:not([data-ends~="d-0"]), [data-node]:not([data-node="d-0"], [data-near~="d-0"])), #map:has([data-node="d-0"]:is(:hover, :focus-visible)) :is(',
    );
  });

  it('shows the hovered domain’s tooltip and lets hover override a selection', () => {
    expect(css).toContain(
      '#map:not([data-selected="d-1"]):has([data-node="d-1"]:is(:hover, :focus-visible)) [data-tooltip="d-1"] { display: block; }',
    );
    expect(css).toContain(
      '#map:has([data-node="d-1"]:is(:hover, :focus-visible)) :is([data-node="d-1"], [data-near~="d-1"], [data-edge][data-ends~="d-1"]) { opacity: 1; }',
    );
  });

  it('refuses slugs that are not valid', () => {
    const bad = buildAtlasGraph([domain({ slug: 'bad"] *{x' })], []);
    expect(() => atlasHighlightCss(bad, '#map')).toThrow(/Invalid atlas slug/);
  });
});
