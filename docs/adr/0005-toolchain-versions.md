# 0005. Toolchain versions and deviations from latest

- Status: Accepted
- Date: 2026-12-02

## Context

The plan calls for current stable releases. At initialisation, a few "latest" releases were
incompatible with the rest of the toolchain. This record explains each pin so it can be revisited
deliberately rather than bumped blindly.

## Decision

| Tool                     | Version                    | Notes                                                                                                                                                                                                                                                            |
| ------------------------ | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Node.js                  | 24.x LTS                   | Pinned in `.nvmrc` and `engines`. 24 ("Krypton") is a supported LTS line with maintenance until April 2028; 26 was also LTS but 24 was chosen for maturity. Astro 7 requires `>=22.23.4`.                                                                        |
| npm                      | 10+                        | Lockfile committed. CI uses `npm ci`.                                                                                                                                                                                                                            |
| Astro                    | 7.x                        | Latest stable at initialisation.                                                                                                                                                                                                                                 |
| TypeScript               | ~6.0                       | **Not 7.x.** TypeScript 7 was the npm `latest`, but `typescript-eslint` supports `<6.1.0` and `@astrojs/check` supports `^5 \|\| ^6`. Revisit when both support 7.                                                                                               |
| ESLint                   | 10.x                       | Flat config with `typescript-eslint` (strict and stylistic, type-checked) and `eslint-plugin-astro`.                                                                                                                                                             |
| Accessibility lint rules | `eslint-plugin-jsx-a11y-x` | **Not `eslint-plugin-jsx-a11y`**, whose latest release does not support ESLint 10. The `-x` fork is maintained by the es-tooling group and is officially supported by `eslint-plugin-astro`, which loads it automatically for the `jsx-a11y-recommended` config. |
| Prettier                 | 3.x                        | With `prettier-plugin-astro`.                                                                                                                                                                                                                                    |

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
