# 0006. Design tokens, page themes, fonts, and no-JS navigation

- Status: Partly superseded by [ADR 0007](0007-utility-first-styling-stack.md). Tokens and styling
  now use Tailwind and shadcn naming. The page-theme model, contrast checking, fonts, no-JS
  popover navigation, and dev-only catalogue described here still stand.
- Date: 2026-12-02

## Context

The site uses two visual environments: dark for the homepage, atlas, and lab, and light for
editorial pages. Components must work in both without duplicated styles. Text must meet WCAG 2.2
AA contrast. Fonts must not cause layout shift or depend on a third-party host at runtime. The
primary navigation must work by keyboard, touch, and without JavaScript.

## Decision

**Tokens.** All visual values are CSS custom properties in `src/styles/tokens.css`. Colour
tokens are defined per theme under `[data-theme='dark']` and `[data-theme='light']`; every other
token is shared under `:root`. No Sass, CSS framework, or CSS-in-JS.

**Themes are per page, not per visitor.** The layout sets `data-theme` on `<html>`. There is no
toggle, and `prefers-color-scheme` is not used, because the theme expresses the type of page.
Because the selectors are attribute-based, a section can also set its own `data-theme`, as the
dev catalogue does.

**Contrast is checked in CI.** `scripts/check-contrast.ts` reads `tokens.css` and checks every
foreground/background pairing the UI uses: 4.5:1 for text, 3:1 for focus rings and control
boundaries.

**Fonts are self-hosted from npm packages.** Space Grotesk, Inter, and JetBrains Mono come from
`@fontsource-variable/*` (SIL OFL 1.1), with versions pinned by the lockfile. They are loaded
through Astro's `fonts` config using the `local` provider, which points at the files in
`node_modules`. Astro emits fingerprinted files under `/_astro/fonts/`, preloads the heading and
body faces, and generates size-matched fallback fonts so text does not shift when the real fonts
load. Only the Latin subset is included.

The `npm` font provider with `remote: false` was tried first. It fails in Astro 7.4 because its
`file://` URLs are passed to `fetch()`. Revisit when that is fixed. Because Astro only _warns_
when a font cannot be resolved, `scripts/verify-build-output.ts` fails the build when no font
files are emitted.

**Primary navigation uses the native Popover API.** Below 48rem the links sit in a
`<div popover>` opened by `<button popovertarget>`. The browser provides open and close, Escape,
light dismiss, focus return, and the button's expanded state for assistive technology, so the
component ships no JavaScript. Where popovers are unsupported (`@supports
selector(:popover-open)` fails), the button stays hidden and the links are shown inline.

**Dev-only catalogue.** A small integration in `astro.config.mjs` injects `/dev/components/`
only when running `astro dev`, so the catalogue never reaches `dist/`.

## Consequences

- Restyling means editing tokens, not components.
- Adding a colour pairing means adding it to the contrast script.
- Changing the mobile navigation's behaviour beyond what popovers offer, such as focus trapping,
  would mean adding JavaScript. It is not needed for a simple disclosure menu.
- Playwright's role matching does not derive the expanded state from `popovertarget`, so the
  browser tests read it from Chromium's accessibility tree through the DevTools Protocol.
