# Contributing

## Workflow

1. Branch from `main`. Use a short, descriptive branch name with a type prefix:
   - `feat/atlas-list-view`
   - `fix/nav-focus-ring`
   - `docs/adr-search`
   - `chore/bump-astro`
2. Keep each change small and reviewable: one story or task per pull request where practical.
3. Run `npm run verify && npm run test:e2e` locally before pushing.
4. Open a pull request into `main`. CI must pass before merging.
5. `main` is the production branch. Once deployment is enabled, every merge to `main` deploys.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/):

```text
feat(atlas): render domain nodes from content data
fix(nav): restore visible focus ring on mobile menu button
docs(adr): record search approach
chore(deps): update astro to 7.5
```

Common types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`, `ci`, `perf`. Use the
imperative mood ("add", not "added"). Keep the subject line under about 72 characters.

## Quality gates

A change is not done just because it looks right in the dev server. Before review:

- `npm run verify` passes: format check, lint, contrast check, type-check, build, and the
  build-output check.
- `npm run test:e2e` passes: browser tests and axe accessibility checks at 360, 768, 1280, and
  1920 px, against both the real build and the fixture build (`npm run verify` produces both).
  New routes are added to `tests/e2e/routes.ts`; new content-driven sections get a check in
  `tests/e2e/content.spec.ts`.
- Pages whose content is not published yet show `EmptyState` and pass `noindex` to the layout.
- No `any`, unexplained type assertions, or suppressed lint or type errors. Use `unknown` at
  untrusted boundaries and narrow it.
- New behaviour is usable by keyboard, has visible focus states, and works without JavaScript
  where the page's core content is concerned.
- No new dependency unless it solves a demonstrated need. Note the reason in the pull request.
- Significant technical decisions get an ADR in [`docs/adr/`](docs/adr/README.md).

## Styling

The stack is Tailwind CSS, shadcn/ui (Radix), Motion, and Lucide. See
[ADR 0007](docs/adr/0007-utility-first-styling-stack.md).

- **Tailwind utilities first.** Use utilities for layout, spacing, typography, colour, borders,
  and responsive behaviour.
- **Use theme utilities, not hard-coded values.** Use `bg-background`, `text-muted-foreground`,
  `border-border`, `text-primary`, `py-section`, `px-gutter`, `max-w-content`, `max-w-measure`,
  and the `text-*` scale. Avoid hex values and arbitrary values like `p-[13px]` unless there is
  no token.
- **Colour values** live only in [`src/styles/tokens.css`](src/styles/tokens.css). A new colour
  pairing needs an entry in [`scripts/check-contrast.ts`](scripts/check-contrast.ts) so CI
  checks it in both themes.
- **Don't repeat long class strings.** Extract a component (Astro for structure, React for UI
  primitives) or a `cva` variant. Merge classes with `cn()`.
- **shadcn first.** Add components with `npx shadcn@latest add <name>`. Review the generated code:
  it must pass strict TypeScript, keep the 44 px target size for primary controls, and use the
  site-wide focus outline (no translucent `ring-ring/50`). Don't add a second component library.
- **Links that look like buttons** use `buttonVariants()` on an `<a>` (see `ButtonLink.astro`).
  `<Button asChild>` does not work across the Astro-to-React boundary.
- **Hydration is opt-in.** React components render as static HTML. Add a `client:*` directive
  only for real interactivity, preferring `client:visible` or `client:idle`.
- **Motion** is for hydrated components only. Respect reduced motion: wrap with
  `<MotionConfig reducedMotion="user">` and use `motion-safe:`/`motion-reduce:` for CSS motion.
- **Icons** come from `lucide-react`, with `aria-hidden="true"` when decorative.
- **Custom CSS** only with a specific reason (SVG/Atlas visuals, specialised animation, browser
  feature workarounds), kept small and commented with the reason.
- **Themes** are set per page through the layout's `theme` prop. Components must work in both.
- Check new components in both themes on the dev-only catalogue at `/dev/components/`, and add
  them to [`src/dev/ComponentCatalogue.astro`](src/dev/ComponentCatalogue.astro).

## Editor setup

The repository includes `.editorconfig` and a Prettier config. Enable format-on-save with
Prettier and the ESLint integration in your editor. Line endings are LF everywhere
(`.gitattributes` enforces this, including on Windows).

## Content

Content is edited in `src/content/` without touching UI code. The
[content guide](docs/content-guide.md) covers:

- fields for each collection
- slug and date conventions
- MDX rules
- images and alt text
- the draft workflow
- the publication checklist
- fixtures

Ground rules:

- **Never invent content.** No made-up projects, employers, dates, metrics, client names, or
  outcomes. Real content comes only from the owner-approved content document.
- **Fixtures must be obviously fake** and live only in `src/content-fixtures/` with
  `fixture: true`. The build-output check rejects fixture builds.
- **Publishing is explicit.** Entries default to `draft`; set `status: published` only after the
  publication checklist in the content guide.
- **No confidential material.** No client names, screenshots, architecture details, or private
  links without explicit permission.

## Security

- Never commit secrets, private keys, `.env` files, or production credentials. `.gitignore`
  covers the common cases, but check what you stage.
- Deployment credentials live only in GitHub Actions secrets for a protected environment, never
  in the repository.
