# mahipkaushal.com

Source for the personal engineering portfolio at [mahipkaushal.com](https://mahipkaushal.com).

It is a static site built with [Astro](https://astro.build/) and TypeScript. Every page is
prerendered at build time into `dist/` and served as plain files by Nginx; production runs no
application server.

> **Status:** foundation only. The site currently builds a single placeholder page. Portfolio
> content is added later from a separately supplied, owner-approved content document.

## Prerequisites

- **Node.js 24 LTS.** The exact major is in [`.nvmrc`](.nvmrc). With nvm, run `nvm use`
  (nvm-windows: `nvm use 24`).
- **npm 10 or later** (bundled with Node 24).

## Setup

```sh
npm ci
npm run dev
```

The dev server runs at <http://localhost:4321/>.

## Scripts

| Command                | What it does                                                         |
| ---------------------- | -------------------------------------------------------------------- |
| `npm run dev`          | Start the local dev server with hot reload.                          |
| `npm run build`        | Type-check (`astro check`), then build the static site into `dist/`. |
| `npm run preview`      | Serve the built `dist/` locally to test the production output.       |
| `npm run check`        | Type-check `.astro` and TypeScript files only.                       |
| `npm run lint`         | Run ESLint (TypeScript, Astro, and accessibility rules).             |
| `npm run lint:fix`     | Run ESLint and apply automatic fixes.                                |
| `npm run format`       | Format all files with Prettier.                                      |
| `npm run format:check` | Check formatting without writing changes.                            |
| `npm run verify`       | Run every quality gate: format check, lint, type-check, and build.   |

Run `npm run verify` before opening a pull request. CI runs the same checks.

## Project layout

```text
.github/workflows/   CI workflows
docs/adr/            Architecture decision records
src/pages/           Routes (file-based routing)
astro.config.mjs     Astro configuration, including the production origin
eslint.config.js     ESLint flat config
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
