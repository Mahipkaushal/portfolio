# 0005. Toolchain versions and deviations from latest

- Status: Accepted
- Date: 2026-12-02

## Context

The plan calls for current stable releases. At initialisation, a few "latest" releases were
incompatible with the rest of the toolchain. This record explains each pin so it can be revisited
deliberately rather than bumped blindly.

## Decision

| Tool                     | Version                       | Notes                                                                                                                                                                                                                                                            |
| ------------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js                  | 24.x LTS                      | Pinned in `.nvmrc` and `engines`. 24 ("Krypton") is a supported LTS line with maintenance until April 2028; 26 was also LTS but 24 was chosen for maturity. Astro 7 requires `>=22.23.4`.                                                                        |
| npm                      | 10+                           | Lockfile committed. CI uses `npm ci`.                                                                                                                                                                                                                            |
| Astro                    | 7.x                           | Latest stable at initialisation.                                                                                                                                                                                                                                 |
| TypeScript               | ~6.0                          | **Not 7.x.** TypeScript 7 was the npm `latest`, but `typescript-eslint` supports `<6.1.0` and `@astrojs/check` supports `^5 \|\| ^6`. Revisit when both support 7.                                                                                               |
| ESLint                   | 10.x                          | Flat config with `typescript-eslint` (strict and stylistic, type-checked) and `eslint-plugin-astro`.                                                                                                                                                             |
| Accessibility lint rules | `eslint-plugin-jsx-a11y-x`    | **Not `eslint-plugin-jsx-a11y`**, whose latest release does not support ESLint 10. The `-x` fork is maintained by the es-tooling group and is officially supported by `eslint-plugin-astro`, which loads it automatically for the `jsx-a11y-recommended` config. |
| Prettier                 | 3.x                           | With `prettier-plugin-astro`.                                                                                                                                                                                                                                    |
| `@types/node`            | 24.x                          | Matches the Node runtime major.                                                                                                                                                                                                                                  |
| Playwright               | 1.x (Chromium only)           | Browser tests against the production build. Chromium only for now; add WebKit or Firefox projects if a browser-specific defect appears.                                                                                                                          |
| `@axe-core/playwright`   | 4.x                           | Automated accessibility checks. Serious and critical violations fail the test.                                                                                                                                                                                   |
| Fonts                    | `@fontsource-variable/*` 5.x  | Self-hosted through Astro's `local` font provider. See ADR 0006.                                                                                                                                                                                                 |
| Tailwind CSS             | 4.x                           | Through `@tailwindcss/vite`, which supports Vite 8 as used by Astro 7. Plus `@tailwindcss/typography` and `prettier-plugin-tailwindcss`. See ADR 0007.                                                                                                           |
| React                    | 19.x                          | Through `@astrojs/react` 7.x, for shadcn/ui, Radix, and Motion.                                                                                                                                                                                                  |
| shadcn/ui CLI            | 4.x                           | `components.json` uses the `radix-nova` style and Lucide icons. Generated components live in `src/components/ui/`. The `shadcn` package is a dependency because `global.css` imports `shadcn/tailwind.css`, which provides keyframes and `data-*` variants.      |
| `cn`                     | 0.5.x                         | Class-name merging, published by shadcn as a replacement for `clsx` + `tailwind-merge`. No dependencies and no install scripts.                                                                                                                                  |
| React lint rules         | `eslint-plugin-react-hooks` 7 | **Not `eslint-plugin-react`**, which supports ESLint up to 9.7 only.                                                                                                                                                                                             |
| `@astrojs/mdx`           | 8.x                           | MDX for case studies (ADR 0008).                                                                                                                                                                                                                                 |
| Vitest                   | 5.x                           | Unit tests for pure modules (content provider, integrity rules, helpers). Modules importing `astro:*` are covered by the build and browser tests instead.                                                                                                        |

### Local Windows builds

- **Use Node 24.23 or later.** Node 24.14 crashed at the end of `astro build` with a libuv
  assertion (`UV_HANDLE_CLOSING`); 24.23 does not.
- **`npm run build` preloads `scripts/fs-retry-windows.mjs`.** Microsoft Defender's real-time
  scanning briefly locks newly written files, so Astro's cleanup of `dist/.prerender/` failed
  with `ENOTEMPTY`/`EPERM`. Astro calls `fs.promises.rm` without retries. The preload adds short
  retries on Windows only and does nothing on Linux (CI, production builds).
- Remove the preload once Astro retries these deletes itself.

### Dependency override

`@tailwindcss/typography` pins `postcss-selector-parser@6.0.10`, which is affected by
GHSA-rj75-hqrm-r3gf (moderate: CPU exhaustion on crafted selectors). `package.json` overrides it
to `^6.1.5`, a compatible minor release with the fix. Remove the override when the plugin updates
its dependency.

### Known audit finding (accepted)

`npm audit` reports a moderate-severity advisory (GHSA-g3hv-75wg-m249, a minimatch
denial-of-service through crafted glob patterns) in the copy of `minimatch` bundled with
`eslint-plugin-jsx-a11y-x`. It is accepted because:

- it is a development-only dependency and never reaches the built site;
- the glob patterns it evaluates come from this repository's own lint configuration, not from
  untrusted input;
- the only automatic fix (`npm audit fix --force`) downgrades the plugin to an older major
  version.

Re-check when the fork publishes an update.

## Consequences

- Dependency updates should arrive through reviewed pull requests, one tool family at a time.
- When upgrading TypeScript or switching back to `eslint-plugin-jsx-a11y`, update this record.
