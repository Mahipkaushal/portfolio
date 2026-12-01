# Contributing

## Workflow

1. Branch from `main`. Use a short, descriptive branch name with a type prefix:
   - `feat/atlas-list-view`
   - `fix/nav-focus-ring`
   - `docs/adr-search`
   - `chore/bump-astro`
2. Keep each change small and reviewable: one story or task per pull request where practical.
3. Run `npm run verify` locally before pushing.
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

- `npm run verify` passes. It runs the format check, lint, type-check, and build.
- No `any`, unexplained type assertions, or suppressed lint or type errors. Use `unknown` at
  untrusted boundaries and narrow it.
- New behaviour is usable by keyboard, has visible focus states, and works without JavaScript
  where the page's core content is concerned.
- No new dependency unless it solves a demonstrated need. Note the reason in the pull request.
- Significant technical decisions get an ADR in [`docs/adr/`](docs/adr/README.md).

## Editor setup

The repository includes `.editorconfig` and a Prettier config. Enable format-on-save with
Prettier and the ESLint integration in your editor. Line endings are LF everywhere
(`.gitattributes` enforces this, including on Windows).

## Content

Content editing conventions (frontmatter, MDX components, images, drafts, and the publication
checklist) will be documented here when the content model is built.

Ground rules that already apply:

- **Never invent content.** No made-up projects, employers, dates, metrics, client names, or
  outcomes. Real content comes only from the owner-approved content document.
- **Fixtures must be obviously fake** and must never reach production output.
- **No confidential material.** No client names, screenshots, architecture details, or private
  links without explicit permission.

## Security

- Never commit secrets, private keys, `.env` files, or production credentials. `.gitignore`
  covers the common cases, but check what you stage.
- Deployment credentials live only in GitHub Actions secrets for a protected environment, never
  in the repository.
