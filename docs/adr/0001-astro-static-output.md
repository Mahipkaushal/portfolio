# 0001. Astro with fully static output

- Status: Accepted
- Date: 2026-12-02

## Context

The portfolio is content-driven: case studies, domain pages, experience, and a small number of
deliberate interactions (chiefly the Engineering Atlas). It will be hosted on an existing VM that
already runs Nginx for other services, and should not add a runtime process there. Pages must be
fast, crawlable, and usable without JavaScript.

## Decision

- Use **Astro** (7.x at initialisation) with **strict TypeScript**.
- Set `output: 'static'`: every public route is prerendered at build time into `dist/`.
- Ship HTML and CSS by default. Client-side JavaScript is added only for specific interactions,
  scoped to the components that need it (Astro islands or component `<script>` blocks).
- URL shape: `build.format: 'directory'` with `trailingSlash: 'always'`. A page at
  `src/pages/about.astro` is emitted as `dist/about/index.html` and canonically addressed as
  `/about/`. See ADR 0004 for why this suits Nginx.
- The production origin is configured once, as `site` in `astro.config.mjs`.

## Consequences

- No server-side rendering, request-time data, or server endpoints. Anything dynamic must be
  computed at build time or run in the browser.
- Content changes require a rebuild and redeploy, which the CI pipeline handles.
- Internal links must use the trailing-slash form (`/about/`), or they will incur a redirect.
- Progressive enhancement is the default: core content and navigation must work with JavaScript
  disabled.
