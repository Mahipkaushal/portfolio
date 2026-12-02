# 0011. Atlas relationships, layout, interaction, and domain pages

- Status: Accepted
- Date: 2026-12-02
- Extends: [ADR 0003](0003-svg-typescript-atlas.md). Changes [ADR 0008](0008-content-model-and-integrity-gate.md): domains no longer have `related`.

## Context

Milestone 4 builds the Engineering Atlas: build-time SVG, an equivalent text representation, real
links, and deterministic layout (ADR 0003). An owner review asked for a map of experience rather
than a static diagram:

- relationships that mean something and agree everywhere they appear;
- readable labels;
- hover, selection, and keyboard interaction;
- domain cards that are easy to scan;
- a usable mobile view.

Two problems came up in review:

- Hand-declared `related` lists on domains could disagree with the relationships implied by
  projects.
- Any atlas link needs a destination, but domain pages were planned for Milestone 5.

## Decision

**One relationship model.** Two domains are connected only when a work item names one as its
primary domain and the other as a secondary domain. The `related` field is removed from the
domain schema. `buildAtlasGraph` (`src/lib/atlas/graph.ts`) derives everything from domains and
work items:

- nodes, edges (each carrying the projects that justify it), and connected-domain lists;
- per-domain primary and secondary projects, and therefore every count.

The map, tooltips, selection panel, cards, homepage preview, and domain pages all read this one
graph.

**Layout** (`src/lib/atlas/layout.ts`, pure and unit-tested):

- Connected domains sit on an oval. Their order around it is chosen to minimise crossings, then
  line length: exhaustively up to 9 nodes, by pairwise swaps above that. The first domain stays
  at the top.
- Domains with no shared projects sit below a rule, in balanced rows under a caption. They are
  not joined by invented lines.
- Labels sit beside nodes facing outwards, or above and below at the top and bottom. Label boxes
  are recorded and a unit test checks for overlaps.
- The viewBox is sized for a column of about 800px, so labels render at about 14–17px from
  tablet to desktop.
- Line width grows with the number of shared projects.

**Interaction** (AtlasExplorer):

- Hover or keyboard focus shows a tooltip (domain, counts, up to three projects), keeps the
  domain's neighbourhood, and fades the rest. This is generated CSS using `:has()`, with no
  script.
- Click, Enter, or Space selects a domain. The selected node is filled and ringed. The panel
  shows its projects, the domains it shares them with and through which projects, and a link to
  the domain page. Its card is marked "Selected", and the URL fragment records the selection.
- Clicking empty map space, "Clear selection", or Escape clears it.
- About 80 lines of plain TypeScript using delegated listeners, loaded only on the atlas page.
- Without JavaScript, every node and chip is a link to its domain's card.
- The initial state is neutral: no domain selected. The panel shows totals and an instruction,
  so visitors see the whole atlas first.

**Responsive.**

- Medium screens and up: the map. Large screens: the panel sits beside the map and stays in view
  while scrolling.
- Small screens: a horizontally scrolling strip of domain chips drives the same panel.
- Cards are the complete atlas everywhere: one, two, or three columns.

**Cards** show number, title, a description of about 140 characters, the project count, and an
"Explore domain" cue. The whole card links to the domain page. Relationships are left to the
map, the panel, and domain pages.

**Domain pages** (`/domains/<slug>/`) are built in this milestone, so every destination works.
Milestone 5 extends them.

**Dev toolbar.** Astro's development toolbar is disabled. It floated over the map in
`astro dev` and looked like a site control.

## Consequences

- Relationships can't drift from the evidence: to connect two domains, record the project that
  connects them.
- Domains without shared projects are visibly separate. That is accurate, and it highlights
  domains that rest on a single project.
- The atlas page ships a small script; the homepage preview and domain pages ship none.
- Keyboard users on medium and large screens meet each domain twice (map node, then card).
- Label widths are estimated from character counts, so a very long title needs a shorter
  wording.
