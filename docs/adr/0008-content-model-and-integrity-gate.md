# 0008. Content model, fixtures, and build-time integrity gate

- Status: Accepted
- Date: 2026-12-02
- Implements: [ADR 0002](0002-local-content-provider-boundary.md)

## Context

Milestone 2 needed a validated content model and a provider boundary before any real content
exists. The model has to:

- catch malformed or inconsistent content at build time
- keep sample data from ever reaching production
- make attribution and publication explicit
- be testable without running Astro

## Decision

**Collections**

There are four collections, defined in `src/content.config.ts`:

- `domains`, `work` and `experience`, as YAML
- `caseStudies`, as Markdown or MDX

Schemas are strict: unknown fields are rejected. Shared field schemas live in
`src/lib/content/fields.ts`:

- month dates (`YYYY-MM`)
- periods
- HTTPS-only public links
- `ownership` (`sole` / `lead` / `contributor`)
- `status` (default `draft`)
- `fixture`

**Explicit attribution and publication**

- `ownership` is required on work items.
- `status` defaults to `draft`.
- Outbound links need `approved: true` before a published entry may include them.

These make every public claim a deliberate decision.

**Provider**

- `createContentProvider(adapter, options)` holds all sorting, draft filtering, cross-linking
  (work item → case study) and lookups. It is pure TypeScript and unit-tested with Vitest using
  in-memory snapshots.
- `local-source.ts` is the only module that touches `astro:content`.
- Lookups return `null` when not found.
- Drafts are visible in the dev server and excluded from builds.

**Integrity gate**

- `validateContent` (`integrity.ts`) checks rules that span entries. Each case below is an error:
  - a slug that isn't lowercase kebab-case
  - a duplicate slug
  - a broken reference, or a domain related to itself
  - a published entry that references a draft
  - more than one case study for a work item
  - a `featuredOrder` misused or repeated
  - an unapproved link on a published entry
  - a technology spelled inconsistently
  - a fixture outside the fixtures folder, or an unmarked entry inside it
- The provider throws `ContentIntegrityError` listing every issue.
- `src/middleware.ts` runs it during prerendering, so every build is checked even before any page
  reads content.

**Fixtures**

- Sample data lives in `src/content-fixtures/` and is selected with Astro's `--mode fixtures`
  (`npm run dev:fixtures`, `npm run build:fixtures` → `dist-fixtures/`). It needs no environment
  variables and works the same on every operating system.
- Fixture builds add `<meta name="content-source" content="fixtures">` and `noindex, nofollow`.
- `npm run verify:dist` fails on that marker unless `--allow-fixtures` is passed, which only the
  CI fixture check does, against `dist-fixtures/`.

**Not modelled yet**

- Atlas relationship strength (primary/secondary): added in Milestone 4 if the atlas design needs
  it.
- A separate technologies collection: free-text technologies with a spelling-consistency check
  are enough for now.
- Lab entries: Milestone 6.

## Consequences

- Content errors fail the build with a readable list of every problem, not just the first.
- Real content is still empty. The glob loader logs "No files found" warnings for the four
  collections until the project-content document is supplied.
- Pages and future CMS adapters share one contract (`types.ts`) and one set of rules.
- Adding a field means updating the schema, the type, the adapter mapping and, if it carries a
  cross-entry rule, `integrity.ts` with a unit test.
