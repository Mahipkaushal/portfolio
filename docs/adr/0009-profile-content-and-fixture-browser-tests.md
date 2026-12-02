# 0009. Profile content, empty states, and fixture browser tests

- Status: Accepted
- Date: 2026-12-02
- Extends: [ADR 0008](0008-content-model-and-integrity-gate.md)

## Context

Milestone 3 builds the homepage, About, Experience, and Contact pages. Three problems came up:

- The homepage hero (positioning headline, summary) and the About page need personal copy. Writing
  it into components would hard-code unapproved claims and mix content with presentation.
- Real content is empty until the project-content document arrives, so the pages must build and
  stay honest with no content at all.
- The browser tests ran only against `dist/`, which has no content, so the content-driven sections
  were never rendered in a browser or checked for accessibility.

## Decision

**Profile collection**

- A fifth collection, `profile`, holds a single Markdown/MDX entry.
  - Its frontmatter has `headline` and `summary`.
  - Its body is the About page.
- `content.getProfile()` returns it, or `null`.
- The integrity rules allow at most one profile entry. Draft and fixture rules apply as usual.

**Empty content**

- Each homepage section renders only when its data exists. With no profile, the hero shows only
  the site name and the calls to action.
- Content pages with nothing published show `EmptyState` (marked `data-empty-state`) and are
  `noindex`. The homepage is `noindex` until a profile is published.
- BaseLayout emits a single robots directive. Fixture builds always get `noindex, nofollow`.

**Fixture browser tests**

- Playwright runs every spec against two builds, each at the four viewport widths:
  - `dist/`, served on port 4321
  - `dist-fixtures/`, served on port 4322, in projects prefixed `fixtures-`
- Tests read the build type from `project.metadata.content`. `tests/e2e/content.spec.ts` checks
  section order, featured ordering, draft exclusion, and date formatting against the fixture
  build.
- CI uploads `dist-fixtures/` as a separate, test-only artifact, named `dist-fixtures-<sha>`. The
  deployable artifact is still only `dist-<sha>`.

**Links to unbuilt pages**

Homepage domains and work cards don't link to detail pages yet. Those routes arrive in
Milestone 5, and the build-output check rejects links to missing pages.

## Consequences

- No personal copy lives in components. The only fixed copy is neutral UI text: headings, button
  labels, and the contact intro.
- The browser test run roughly doubles (8 projects), but every content-driven section gets axe,
  overflow, and structure checks at every width.
- Running the browser tests locally needs both builds. `npm run verify` produces them.
