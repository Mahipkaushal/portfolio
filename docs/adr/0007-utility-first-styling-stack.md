# 0007. Utility-first styling: Tailwind CSS, shadcn/ui, Radix, Motion, Lucide

- Status: Accepted (owner decision, 2026-12-02)
- Date: 2026-12-02
- Supersedes: the token, theme, and styling parts of ADR 0006. Its font and navigation decisions
  still stand.
- Amends: ADR 0003 and the non-goals in `docs/adr/README.md`, which excluded a client framework,
  component library, and animation library by default.

## Context

Milestone 1 began with hand-written CSS: token, reset, typography, and utility stylesheets plus
scoped component styles. The owner chose a utility-first stack instead, to speed up UI work and
use well-known, accessible component patterns. The design direction stays the same: dark
homepage, atlas, and lab; light editorial pages; the established palette, type, spacing, and
restrained motion.

## Decision

**Stack**

- **Tailwind CSS 4**, through `@tailwindcss/vite`, is the primary styling system. It is
  configured in CSS (`src/styles/global.css`); there is no `tailwind.config.js`.
- **shadcn/ui** (Radix base) provides reusable components. They are generated into
  `src/components/ui/`, and we own and edit that code. Their configuration is in
  `components.json`.
- **Radix UI primitives** (`radix-ui`) are used where an accessible interactive component needs
  them.
- **Motion** (`motion/react`) is for animations and transitions in hydrated components. It must
  respect reduced motion.
- **Lucide** (`lucide-react`) is the only icon library.
- **`@tailwindcss/typography`** styles long-form content (`prose`).
- **`@astrojs/react`** renders the React components.

No other component library is used alongside shadcn/ui.

**Tokens**

- Colour values live in `src/styles/tokens.css` under `[data-theme='dark' | 'light']`, using
  shadcn's semantic names (`--background`, `--foreground`, `--primary`, `--muted-foreground`,
  `--border`, `--ring`, ...), plus `--primary-strong` for hover and emphasis.
- The palette is unchanged from ADR 0006; only the names changed.
- `@theme inline` in `global.css` exposes the tokens as utilities (`bg-background`,
  `text-muted-foreground`). The fluid type scale, named spacing (`py-section`, `px-gutter`,
  `h-header`), widths (`max-w-narrow | content | wide | measure`), radius, and fonts are also
  Tailwind theme values.
- The `dark:` variant follows the nearest `data-theme`, not shadcn's `.dark` class.
- `scripts/check-contrast.ts` checks the renamed tokens in CI.

**Hydration**

React components render to static HTML by default: no `client:*` directive, no JavaScript. Add a
`client:*` directive only when a component is genuinely interactive, and prefer `client:visible`
or `client:idle`. The first hydrated component on a page adds the React runtime, roughly 60 KB
gzipped.

**Astro and React boundary**

- Radix `Slot` (`asChild`) cannot reach elements passed from Astro into a React component.
  Links styled as buttons or badges therefore use `buttonVariants()` and `badgeVariants()`
  directly on an `<a>` in Astro (see `ButtonLink.astro`).
- Structural, non-interactive pieces stay as Astro components with Tailwind classes: layouts,
  header, footer, Container, SectionHeading, Eyebrow, SkipLink.
- UI primitives (Button, Badge, Card, Separator) and future interactive components are React.

**Changes to generated shadcn components**

- Button sizes are raised so the default button is a 44 px touch target.
- Hover uses `primary-strong`.
- The outline variant uses the `input` boundary colour.
- shadcn's translucent focus ring (`ring-ring/50`) is removed, so every control uses the
  site-wide solid `:focus-visible` outline, which the contrast check verifies.

**Custom CSS that remains**

Each of these has a specific justification:

1. `global.css` base layer: document defaults, the focus indicator, text selection, and the
   reduced-motion override.
2. The `.prose` token mapping. It is unlayered so it overrides the typography plugin's own colour
   variables.
3. `PrimaryNav.astro`: a scoped block that overrides the browser's built-in popover styles inside
   `@supports` and a media query.

Future candidates are the Atlas SVG visualisation and any advanced visual effect.

**Mobile navigation**

It stays a native popover with no JavaScript (ADR 0006), restyled with Tailwind. shadcn's Sheet
would need hydration, and the menu would not open without JavaScript.

**Tooling**

- `prettier-plugin-tailwindcss` sorts class names, including inside `cn()` and `cva()`.
- `eslint-plugin-react-hooks` and `eslint-plugin-jsx-a11y-x` lint `.tsx` files.
- `eslint-plugin-react` is not used, because it does not support ESLint 10.

## Consequences

- Components are styled with utilities. Repeated class combinations become a component or a
  `cva` variant, not a new stylesheet.
- Restyling the palette means editing `tokens.css`. shadcn components follow automatically.
- `shadcn add <component>` generates new components. Review generated code against the strict
  TypeScript settings, the 44 px target size, and the focus-outline rule before using it.
- The build emits Astro's React client runtime even when no page uses it. It is not referenced
  and not downloaded until the first hydrated component exists.
- `cn` comes from shadcn's `cn` package, its current default, rather than a local
  `clsx` + `tailwind-merge` helper. `src/lib/utils.ts` re-exports it.
