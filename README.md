# mahipkaushal.com

Source for the personal engineering portfolio at [mahipkaushal.com](https://mahipkaushal.com).

It is a static site built with [Astro](https://astro.build/) and TypeScript. Every page is
prerendered at build time into `dist/` and served as plain files by Nginx; production runs no
application server.

UI is styled with [Tailwind CSS](https://tailwindcss.com/) and
[shadcn/ui](https://ui.shadcn.com/) components (Radix primitives), with
[Motion](https://motion.dev/) for animation and [Lucide](https://lucide.dev/) icons. React
components render to static HTML unless a page needs them to be interactive. See
[ADR 0007](docs/adr/0007-utility-first-styling-stack.md).

> **Status:** in development. The homepage, Engineering Atlas, domain pages, About, Experience,
> and Contact pages are built and render from content data; Work and Lab are placeholders. Portfolio content is added
> from the owner's evidence document: drafts are reviewed privately (`npm run dev:drafts`) and
> committed only once approved. Run `npm run dev:fixtures` to see the pages with sample data.

## Prerequisites

- **Node.js 24 LTS.** The major version is in [`.nvmrc`](.nvmrc). With nvm, run `nvm use`
  (nvm-windows: `nvm use 24.23.0` or later). On Windows, use **24.23 or later**: earlier 24.x
  releases crash at the end of the build (see
  [ADR 0005](docs/adr/0005-toolchain-versions.md#local-windows-builds)).
- **npm 10 or later** (bundled with Node 24).

## Setup

```sh
npm ci
npm run dev
```

The dev server runs at <http://localhost:4321/>. While it is running, a catalogue of the shared
components in both themes is available at <http://localhost:4321/dev/components/>. That page
exists only in the dev server and is never part of a production build.

## Scripts

| Command                   | What it does                                                                   |
| ------------------------- | ------------------------------------------------------------------------------ |
| `npm run dev`             | Start the local dev server with hot reload.                                    |
| `npm run dev:fixtures`    | Dev server using sample content from `src/content-fixtures/`.                  |
| `npm run dev:drafts`      | Dev server with private, unapproved drafts from `src/content-drafts/` added.   |
| `npm run build`           | Type-check (`astro check`), then build the static site into `dist/`.           |
| `npm run build:fixtures`  | Build with sample content into `dist-fixtures/` (tests only; never deployed).  |
| `npm run preview`         | Serve the built `dist/` locally to test the production output.                 |
| `npm run check`           | Type-check `.astro` and TypeScript files only.                                 |
| `npm run check:contrast`  | Check the colour tokens against WCAG 2.2 AA contrast ratios.                   |
| `npm run lint`            | Run ESLint (TypeScript, Astro, and accessibility rules).                       |
| `npm run lint:fix`        | Run ESLint and apply automatic fixes.                                          |
| `npm run format`          | Format all files with Prettier.                                                |
| `npm run format:check`    | Check formatting without writing changes.                                      |
| `npm run verify:dist`     | Check `dist/`: fonts, internal links and assets resolve, no fixture content.   |
| `npm run verify:fixtures` | Build with sample content and check `dist-fixtures/` (for browser tests).      |
| `npm run test:unit`       | Unit tests (Vitest): content provider, integrity rules, helpers.               |
| `npm run test:e2e`        | Browser tests (Playwright + axe) on `dist/` and `dist-fixtures/`, four widths. |
| `npm run verify`          | All static gates, plus both builds and their output checks.                    |

Before opening a pull request, run:

```sh
npm run verify && npm run test:e2e
```

CI runs the same checks. The first time you run browser tests on a machine, install the browser
with `npx playwright install chromium`.

## Project layout

```text
.github/workflows/      CI workflows
docs/adr/               Architecture decision records
public/                 Files served as-is (favicon)
scripts/                Build-time checks (contrast, build output) and the Windows build fix
src/components/ui/      shadcn/ui components (generated, then owned and edited here)
src/components/         Our components, grouped by feature (home/, atlas/, work/, shared/, ...)
src/config/site.ts      Site name, primary navigation, approved contact links
src/content/            Real portfolio content (YAML, Markdown/MDX); see docs/content-guide.md
src/content-drafts/     Private, unapproved drafts (git-ignored); previewed with dev:drafts
src/content-fixtures/   Sample content for development and tests only; never deployed
src/content.config.ts   Content collection schemas
src/dev/                Dev-only pages (component catalogue); never built
src/layouts/            Page layouts (BaseLayout, EditorialLayout)
src/lib/content/        Content provider, types, field schemas, integrity rules
src/lib/atlas/          Atlas graph, deterministic layout, and highlight CSS (pure functions)
src/lib/                Other helpers (`cn` in utils.ts, navigation, display formatting)
src/middleware.ts       Build-time content integrity gate
src/pages/              Routes (file-based routing)
src/styles/tokens.css   Theme colour tokens: the single source of truth for colour
src/styles/global.css   Tailwind entry point: theme mapping and minimal base styles
tests/unit/             Vitest unit tests
tests/e2e/              Playwright browser tests
astro.config.mjs        Astro configuration: origin, integrations, fonts, dev catalogue
components.json         shadcn/ui configuration
eslint.config.js        ESLint flat config
playwright.config.ts    Browser test configuration and viewport projects
vitest.config.ts        Unit test configuration
```

The directory structure grows as features are added; folders are created when they are needed.

## URLs

Pages are emitted as `route/index.html` and addressed with a trailing slash: `/about/`, not
`/about`. Write internal links in that form. See
[ADR 0001](docs/adr/0001-astro-static-output.md).

## Deployment

**Production deployment is not enabled yet.**

The intended flow (see [ADR 0004](docs/adr/0004-ci-built-artifact-static-nginx-deployment.md)):

1. A merge to `main` triggers a build in GitHub Actions with every quality gate.
2. Only the built `dist/` artifact is uploaded over SSH to a new, versioned release directory on
   the server.
3. The release is validated, then made live by atomically switching a `current` symlink.
4. Nginx serves `current` as static files. Rollback means pointing `current` at an earlier
   release.

## Further reading

- [Contributing guide](CONTRIBUTING.md)
- [Architecture decision records and non-goals](docs/adr/README.md)
