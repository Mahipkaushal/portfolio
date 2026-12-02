import { defineConfig, devices, type Project } from '@playwright/test';

const isCI = Boolean(process.env.CI);

/**
 * End-to-end tests run against production builds served by `astro preview`:
 *
 * - `dist/` (real content) on port 4401: what would be deployed.
 * - `dist-fixtures/` (sample content) on port 4402: exercises content-driven
 *   sections that real content does not fill yet. Never deployed.
 *
 * Build both first: `npm run build && npm run build:fixtures` (`npm run verify`
 * does both). Each build is tested at the four viewport widths from the plan.
 * Tests read `project.metadata.content` (see tests/e2e/content-source.ts).
 */
// Not 4321: that is the dev server's port, and a running dev server would be
// reused (`reuseExistingServer`) instead of serving the production build.
const SERVERS = {
  content: { port: 4401, outDir: 'dist' },
  fixtures: { port: 4402, outDir: 'dist-fixtures' },
} as const;

const VIEWPORTS: Project[] = [
  {
    name: 'mobile-360',
    use: {
      ...devices['Desktop Chrome'],
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
    },
  },
  {
    name: 'tablet-768',
    use: { ...devices['Desktop Chrome'], viewport: { width: 768, height: 1024 }, hasTouch: true },
  },
  {
    name: 'laptop-1280',
    use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } },
  },
  {
    name: 'desktop-1920',
    use: { ...devices['Desktop Chrome'], viewport: { width: 1920, height: 1080 } },
  },
];

const baseURL = (port: number): string => `http://localhost:${String(port)}`;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['github'], ['html', { open: 'never' }]] : [['list']],
  use: {
    // Record traces only when a failed test is retried (CI), to keep local runs light.
    trace: 'on-first-retry',
  },
  projects: [
    ...VIEWPORTS.map((project) => ({
      ...project,
      metadata: { content: 'content' },
      use: { ...project.use, baseURL: baseURL(SERVERS.content.port) },
    })),
    ...VIEWPORTS.map((project) => ({
      ...project,
      name: `fixtures-${project.name ?? ''}`,
      metadata: { content: 'fixtures' },
      use: { ...project.use, baseURL: baseURL(SERVERS.fixtures.port) },
    })),
  ],
  // `--ignore-lock` lets both preview servers run at once.
  webServer: Object.values(SERVERS).map(({ port, outDir }) => ({
    command: `npx astro preview --port ${String(port)} --outDir ${outDir} --ignore-lock`,
    url: `${baseURL(port)}/`,
    reuseExistingServer: !isCI,
    timeout: 60_000,
  })),
});
