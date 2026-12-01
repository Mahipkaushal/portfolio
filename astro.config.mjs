// @ts-check
import { defineConfig } from 'astro/config';

// Canonical production origin. Used for canonical URLs, the sitemap, and
// Open Graph metadata. This is the single place the production origin is set.
const SITE_ORIGIN = 'https://mahipkaushal.com';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  site: SITE_ORIGIN,

  // Every public route is prerendered at build time. No server runtime.
  output: 'static',

  // `/about` is emitted as `dist/about/index.html` and is canonically
  // addressed as `/about/`. This matches Nginx's default directory handling
  // (`/about` -> 301 -> `/about/`), so no custom rewrite rules are needed.
  // See docs/adr/0004-ci-built-artifact-static-nginx-deployment.md.
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
});
