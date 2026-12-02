# Architecture Decision Records

Short records of significant technical decisions: the context, the decision, and its consequences.
Add a new record rather than rewriting an accepted one; mark superseded records as such and link
to their replacement.

| ADR                                                          | Title                                                             | Status                    |
| ------------------------------------------------------------ | ----------------------------------------------------------------- | ------------------------- |
| [0001](0001-astro-static-output.md)                          | Astro with fully static output                                    | Accepted                  |
| [0002](0002-local-content-provider-boundary.md)              | Local content behind a provider boundary                          | Accepted                  |
| [0003](0003-svg-typescript-atlas.md)                         | Engineering Atlas as SVG and TypeScript                           | Accepted                  |
| [0004](0004-ci-built-artifact-static-nginx-deployment.md)    | CI-built artifact, static Nginx deployment                        | Accepted                  |
| [0005](0005-toolchain-versions.md)                           | Toolchain versions and deviations from latest                     | Accepted                  |
| [0006](0006-design-tokens-themes-and-navigation.md)          | Design tokens, page themes, fonts, and no-JS navigation           | Partly superseded by 0007 |
| [0007](0007-utility-first-styling-stack.md)                  | Utility-first styling: Tailwind, shadcn/ui, Radix, Motion, Lucide | Accepted                  |
| [0008](0008-content-model-and-integrity-gate.md)             | Content model, fixtures, and build-time integrity gate            | Accepted                  |
| [0009](0009-profile-content-and-fixture-browser-tests.md)    | Profile content, empty states, and fixture browser tests          | Accepted                  |
| [0010](0010-evidence-based-work-model-and-private-drafts.md) | Evidence-based work model and private drafts                      | Accepted                  |
| [0011](0011-atlas-relationships-layout-and-interaction.md)   | Atlas relationships, layout, interaction, and domain pages        | Accepted                  |

## Template

```md
# NNNN. Title

- Status: Proposed | Accepted | Superseded by NNNN
- Date: YYYY-MM-DD

## Context

## Decision

## Consequences
```

## Non-goals for the initial release

These are deliberate exclusions. Revisit them only with a concrete requirement and an explicit
decision recorded as a new ADR.

- **No CMS.** Content is local, typed, and validated at build time (ADR 0002). A CMS decision gate
  exists post-launch; "CMS-ready" is not a reason to deploy one.
- **No application server in production.** Nginx serves static files. No Node.js process, no
  Docker container (ADR 0001, ADR 0004).
- **No database or API** for content that can be generated at build time.
- **No additional UI frameworks or libraries.** The owner chose the styling and UI stack in
  ADR 0007: Tailwind CSS, shadcn/ui on Radix, Motion, Lucide, and React through Astro. Don't add
  another component library, icon set, animation library, or state-management library alongside
  them. React components render statically unless genuinely interactive.
- **No WebGL/3D or graph-visualisation library** for the atlas until SVG and TypeScript are shown
  to be insufficient (ADR 0003).
- **No invented project content.** Domains, work items, case studies, experience, metrics, and
  attribution come only from the separately supplied, owner-approved content document.
- **No analytics or tracking** without an explicit owner decision.
- **No backend contact form** without explicit approval.
