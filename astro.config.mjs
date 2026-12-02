// @ts-check
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig, fontProviders } from 'astro/config';

// Canonical production origin. Used for canonical URLs, the sitemap, and
// Open Graph metadata. This is the single place the production origin is set.
const SITE_ORIGIN = 'https://mahipkaushal.com';

// Fonts are self-hosted from locally installed @fontsource-variable packages,
// whose versions are pinned by package-lock.json. The local provider reads the
// files from node_modules, so builds need no network access for fonts.
// All three families are SIL Open Font License 1.1 and are variable fonts:
// one file per style covers the full weight range. Latin subset only.
const fontFile = (/** @type {string} */ pkg, /** @type {string} */ file) =>
  `@fontsource-variable/${pkg}/files/${file}`;

/**
 * Registers the component catalogue at /dev/components/ in the dev server only.
 * The route is never injected during `astro build`, so it cannot reach production.
 * @returns {import('astro').AstroIntegration}
 */
function devComponentCatalogue() {
  return {
    name: 'dev-component-catalogue',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command !== 'dev') return;
        injectRoute({
          pattern: '/dev/components',
          entrypoint: './src/dev/ComponentCatalogue.astro',
          prerender: true,
        });
      },
    },
  };
}

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: SITE_ORIGIN,

  // Every public route is prerendered at build time. No server runtime.
  output: 'static',

  // Astro's dev toolbar floats over pages in `astro dev` (never in builds). It
  // covered the atlas map during review and looked like a site control.
  devToolbar: { enabled: false },

  // `/about` is emitted as `dist/about/index.html` and is canonically
  // addressed as `/about/`. This matches Nginx's default directory handling
  // (`/about` -> 301 -> `/about/`), so no custom rewrite rules are needed.
  // See docs/adr/0004-ci-built-artifact-static-nginx-deployment.md.
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },

  // MDX: long-form case studies (src/content/case-studies).
  // React renders shadcn/Radix components. Without a `client:*` directive they
  // are rendered to static HTML at build time and ship no JavaScript; hydrate
  // only genuinely interactive components (see ADR 0007).
  integrations: [mdx(), react(), devComponentCatalogue()],

  vite: {
    plugins: [tailwindcss()],
    server: {
      watch: {
        // Build and test output. Watching it is pointless, and on Windows the
        // watcher's open handles block deleting these folders, so a build run
        // while the dev server is up fails with EPERM.
        ignored: ['**/dist/**', '**/dist-fixtures/**', '**/playwright-report/**'],
      },
    },
  },

  fonts: [
    {
      name: 'Space Grotesk',
      cssVariable: '--font-space-grotesk',
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            src: [fontFile('space-grotesk', 'space-grotesk-latin-wght-normal.woff2')],
            weight: '300 700',
            style: 'normal',
          },
        ],
      },
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      name: 'Inter',
      cssVariable: '--font-inter',
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            src: [fontFile('inter', 'inter-latin-wght-normal.woff2')],
            weight: '100 900',
            style: 'normal',
          },
          {
            src: [fontFile('inter', 'inter-latin-wght-italic.woff2')],
            weight: '100 900',
            style: 'italic',
          },
        ],
      },
      fallbacks: ['system-ui', 'sans-serif'],
    },
    {
      name: 'JetBrains Mono',
      cssVariable: '--font-jetbrains-mono',
      provider: fontProviders.local(),
      options: {
        variants: [
          {
            src: [fontFile('jetbrains-mono', 'jetbrains-mono-latin-wght-normal.woff2')],
            weight: '100 800',
            style: 'normal',
          },
        ],
      },
      fallbacks: ['ui-monospace', 'monospace'],
    },
  ],
});
