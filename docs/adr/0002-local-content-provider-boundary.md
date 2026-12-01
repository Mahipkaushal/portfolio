# 0002. Local content behind a provider boundary

- Status: Accepted
- Date: 2026-12-02

## Context

Content (domains, work items, case studies, experience) changes more often than layout, and its
accuracy matters more than its presentation. A CMS may be justified later, but the current editing
volume does not justify running one. Page components should not depend on where content is stored.

## Decision

- Content lives in the repository: typed structured records plus Markdown/MDX for long-form
  writing, defined as Astro content collections with schemas validated at build time.
- Pages read content through a small application-level provider (in `src/lib/content/`) exposing
  narrow query methods, for example `getDomains()`, `getWorkItemBySlug(slug)`, and
  `getExperience()`. Missing records return an explicit `null` or typed not-found result.
- Sorting, filtering, and draft exclusion are implemented once, inside the provider.
- A future CMS, if adopted, would implement the same contract **at build time**: fetch in CI,
  validate as untrusted input, then prerender. The public site stays static.

## Consequences

- Invalid content, broken references, or duplicate slugs fail the build rather than shipping.
- Switching storage means writing a new provider, not touching page components.
- The provider stays deliberately small. It is not a generic CMS framework, and methods are added
  only when a page needs them.
- Real project content is added only from the separately supplied, owner-approved content
  document. Until then, only clearly labelled fixtures that cannot reach production are allowed.
