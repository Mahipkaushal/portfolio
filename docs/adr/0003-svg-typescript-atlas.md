# 0003. Engineering Atlas as SVG and TypeScript

- Status: Accepted
- Date: 2026-12-02

## Context

The Engineering Atlas is the site's signature navigation: a map of engineering domains and their
relationships. It must be a working navigation system, not decoration. It must be accessible by
keyboard and assistive technology, work on mobile, respect reduced-motion preferences, and remain
understandable without JavaScript. The expected node count is small (tens, not thousands).

## Decision

- Render the atlas as **inline SVG generated at build time** from content data, using
  deterministic layout so it does not rearrange between builds.
- Add interaction (hover, focus, and selected states) with a small amount of plain TypeScript,
  loaded only on pages that include the atlas.
- Render an **equivalent semantic list** from the same data. It is the primary representation on
  small screens and the accessible alternative everywhere.
- Every node is a real link to its domain page, so navigation works without JavaScript.
- Graph and layout transformations are pure functions, so they can be unit-tested.

## Consequences

- No WebGL, 3D, canvas, or graph-visualisation library. Revisit only if SVG and TypeScript are
  shown to be insufficient, and record that as a new ADR.
- Layout is hand-tuned or uses simple deterministic algorithms, not force-directed physics.
- Information must not be conveyed only by position, colour, or animation; the list representation
  carries the same relationships in text.
