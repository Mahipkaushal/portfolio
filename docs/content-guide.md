# Content guide

How portfolio content is structured, authored, validated, and published. The goal is that content
can change without touching UI code, and nothing inaccurate or unapproved can reach the live site.

> **Ground rule:** content comes only from the owner-approved project-content document. Never
> invent projects, employers, dates, technologies, metrics, outcomes, client names, or attribution.
> If a fact is uncertain, leave it out and raise it for owner review.

## Where content lives

| Folder                      | Format          | Collection    | What it holds                                 |
| --------------------------- | --------------- | ------------- | --------------------------------------------- |
| `src/content/profile/`      | Markdown or MDX | `profile`     | Homepage headline and summary; About page     |
| `src/content/domains/`      | YAML            | `domains`     | Engineering domains (Engineering Atlas nodes) |
| `src/content/work/`         | YAML            | `work`        | Work items (metadata)                         |
| `src/content/case-studies/` | Markdown or MDX | `caseStudies` | Long-form case studies, one per work item     |
| `src/content/experience/`   | YAML            | `experience`  | Career history, one file per role             |

- One file per entry. **The file name is the slug**: lowercase kebab-case, used in URLs
  (`distributed-systems.yaml` → `/domains/distributed-systems/`). Renaming a file changes its URL.
- Schemas are in [`src/content.config.ts`](../src/content.config.ts). Unknown fields are rejected,
  so a typo fails the build instead of being silently ignored.
- Dates use month precision: `YYYY-MM` (e.g. `2024-03`). Quote them if your editor complains.

## Fields

### Profile (`src/content/profile/profile.mdx`)

A single entry: the owner's positioning and professional profile. A second file fails the build.

| Field      | Required | Notes                                                                        |
| ---------- | -------- | ---------------------------------------------------------------------------- |
| `headline` | yes      | Role and positioning statement, shown in the homepage hero.                  |
| `summary`  | yes      | Concise professional summary, max 280 characters. Also the meta description. |
| `status`   | no       | `draft` (default) or `published`.                                            |

The body is the About page: background and working approach, starting at `##`. Until a profile is
published, the homepage shows only the name and the About page is not indexed.

### Domain (`src/content/domains/<slug>.yaml`)

| Field          | Required | Notes                                                       |
| -------------- | -------- | ----------------------------------------------------------- |
| `title`        | yes      | Display name.                                               |
| `summary`      | yes      | One or two sentences, max 280 characters.                   |
| `description`  | no       | Longer text for the domain page.                            |
| `order`        | yes      | Integer ≥ 0. Position in the atlas and lists (lower first). |
| `related`      | no       | Slugs of related domains.                                   |
| `capabilities` | no       | Approved capability statements. No proficiency ratings.     |
| `status`       | no       | `draft` (default) or `published`.                           |

### Work item (`src/content/work/<slug>.yaml`)

| Field           | Required | Notes                                                                            |
| --------------- | -------- | -------------------------------------------------------------------------------- |
| `title`         | yes      |                                                                                  |
| `summary`       | yes      | Max 280 characters.                                                              |
| `domains`       | yes      | At least one domain slug.                                                        |
| `ownership`     | yes      | `sole`, `lead`, or `contributor`. States what the owner did versus the team.     |
| `role`          | no       | The owner's role on this work.                                                   |
| `organisation`  | no       | Only with permission to name it publicly.                                        |
| `period`        | no       | `{ start: YYYY-MM, end: YYYY-MM }`. Omit `end` if ongoing.                       |
| `technologies`  | no       | Spell each technology identically everywhere (checked).                          |
| `featured`      | no       | `true` to show on the homepage.                                                  |
| `featuredOrder` | no       | Integer; order among featured items. Only with `featured: true`; must be unique. |
| `links`         | no       | `{ label, url, kind, approved }`. HTTPS, public domains only.                    |
| `cover`         | no       | `{ src, alt }`. See [Images](#images).                                           |
| `status`        | no       | `draft` (default) or `published`.                                                |

Link `kind` is `source`, `demo`, `article`, or `other`. A **published** work item may only contain
links with `approved: true`; the owner sets this after checking the link is public and permitted.

### Case study (`src/content/case-studies/<slug>.mdx`)

Frontmatter:

| Field     | Required | Notes                                              |
| --------- | -------- | -------------------------------------------------- |
| `title`   | yes      |                                                    |
| `summary` | yes      | Max 280 characters.                                |
| `work`    | yes      | Slug of the work item it describes (one per item). |
| `updated` | no       | `YYYY-MM` of the last meaningful revision.         |
| `toc`     | no       | Table of contents; default `true`.                 |
| `status`  | no       | `draft` (default) or `published`.                  |

Body conventions:

- Start at `##`. The page renders the title as the only `h1`. Use `###` for subsections and
  don't skip levels.
- Suggested sections, used only where there is evidence to support them:
  - Overview
  - Problem and constraints
  - Architecture and system boundaries
  - Personal contribution and ownership
  - Engineering decisions and trade-offs
  - Challenges and resolution
  - Outcomes and evidence

  It's fine to leave sections out.

- Plain Markdown covers most needs. Custom MDX components (callouts, figures, galleries) will be
  documented here as they are added; don't import ad-hoc components.
- Code blocks need a language tag (` ```ts `). Keep lines reasonably short.
- No credentials, internal hostnames, private URLs, customer data, or confidential architecture.

### Experience (`src/content/experience/<slug>.yaml`)

| Field          | Required | Notes                                    |
| -------------- | -------- | ---------------------------------------- |
| `role`         | yes      | Job title as held.                       |
| `organisation` | yes      |                                          |
| `period`       | yes      | `{ start, end }`; omit `end` if current. |
| `location`     | no       |                                          |
| `arrangement`  | no       | `on-site`, `hybrid`, or `remote`.        |
| `summary`      | no       | Max 280 characters.                      |
| `highlights`   | no       | Approved responsibility statements.      |
| `technologies` | no       |                                          |
| `status`       | no       | `draft` (default) or `published`.        |

## Images

- **Location:** store images under `src/assets/<collection>/<slug>/`, for example
  `src/assets/work/example-project/cover.webp`.
- **References:** point to them with a path relative to the content file, for example
  `src: ../../assets/work/example-project/cover.webp`.
- **Formats:** prefer WebP or AVIF for photos and screenshots, and SVG for diagrams. Astro
  generates optimised, responsive sizes at build time.
- **Size:** at least 1600 px wide for full-width images, so they stay sharp on high-density
  screens.
- **Alt text is required.** Describe what the image shows and why it matters, in one sentence.
  Don't start with "Image of".
- Only add screenshots, diagrams, or logos you have permission to publish. Blur or remove any
  confidential data.

## Adding the resume

There is no resume page until the owner designates an approved resume. To add one:

1. Put the approved PDF in `public/resume/`, with a stable file name. Check the PDF's document
   properties for personal details you don't want to publish.
2. Create `src/pages/resume.astro`: a short page with a download link (`<a href="/resume/…pdf"
download>`), using `EditorialLayout`.
3. Set `RESUME` in `src/config/site.ts`, for example `{ href: '/resume/', label: 'Resume' }`. The
   homepage hero and the contact page then show a resume action.
4. Add `/resume/` to `tests/e2e/routes.ts`.

## Drafts and publishing

1. New entries default to `status: draft`. Drafts appear in the dev server (`npm run dev`) and are
   excluded from production builds.
2. A published entry cannot reference a draft (the build fails), so publish dependencies first:
   domains, then work items, then case studies.
3. To publish, complete the checklist below, then set `status: published`.

### Publication checklist

- [ ] Every fact comes from the approved project-content document.
- [ ] Role, title, organisation, and dates are accurate.
- [ ] `ownership` and the text distinguish personal contribution from team contribution.
- [ ] Every number, metric, and outcome is supported by evidence and approved.
- [ ] Naming the organisation or client is permitted. No confidential information.
- [ ] Links are public, working, and marked `approved: true`.
- [ ] Images are permitted, optimised, and have meaningful alt text.
- [ ] `npm run verify` passes.

## Validation

Content is checked in two layers, and either one fails the build:

1. **Schemas** (`src/content.config.ts`) check each entry: required fields, formats, dates, URLs,
   and no unknown fields.
2. **Integrity rules** ([`src/lib/content/integrity.ts`](../src/lib/content/integrity.ts)) check
   the content as a whole:
   - slug format and uniqueness
   - references between entries that resolve
   - no published entry referencing a draft
   - at most one case study per work item
   - `featuredOrder` usage
   - approved links on published items
   - consistent technology spelling
   - fixture isolation

The integrity rules run on every build, through `src/middleware.ts`.

## Fixtures (sample data)

`src/content-fixtures/` mirrors `src/content/` with obviously fake entries, for developing layouts
before real content exists.

- `npm run dev:fixtures`: run the dev server with fixtures.
- `npm run build:fixtures`: build with fixtures into `dist-fixtures/`, for tests only.
- The browser tests run against both builds. Content-driven sections (homepage sections, the
  experience timeline, the About body) are checked against the fixture build, so changing
  fixtures can require updating `tests/e2e/content.spec.ts`.
- Every fixture entry sets `fixture: true`. Fixture builds are marked in every page's `<head>`, and
  `npm run verify:dist` rejects them, so fixtures cannot be deployed.

## Reading content in pages

Pages never read files or collections directly. They use the provider:

```astro
---
import { content } from '@/lib/content';

const profile = await content.getProfile(); // null until published
const domains = await content.getDomains(); // sorted; drafts excluded in builds
const item = await content.getWorkItemBySlug(Astro.params.slug); // null if not found
---
```

Sorting, draft filtering, and lookups are defined once, in
[`src/lib/content/provider.ts`](../src/lib/content/provider.ts), and are unit-tested.

## Adding a CMS later

The provider is source-agnostic ([ADR 0002](adr/0002-local-content-provider-boundary.md)). If a
CMS is ever adopted (see the post-launch decision gate in the plan), it plugs in as another
adapter.

1. **Write the adapter.** Implement `ContentSourceAdapter` (`load(): Promise<ContentSnapshot>`)
   in `src/lib/content/`. Fetch from the CMS **at build time** and map its records to the types
   in `types.ts`.
2. **Validate the data.** Treat CMS data as untrusted: validate it with the field schemas in
   `fields.ts` before mapping.
3. **Render case studies.** Implement each case study's `render()` with Astro's Markdown
   rendering, so pages stay unchanged.
4. **Switch the provider.** Point `src/lib/content/index.ts` at the new adapter. The integrity
   rules, sorting, and draft handling apply unchanged.
5. **Keep it static.** No request-time CMS calls; the site stays static and deploys the same way.
