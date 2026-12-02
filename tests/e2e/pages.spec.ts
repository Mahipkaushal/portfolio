/**
 * Structural, responsive, and accessibility checks for every route, at every
 * viewport project defined in playwright.config.ts.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { isFixtureBuild } from './content-source';
import { ROUTES, SITE_ORIGIN } from './routes';

/** WCAG 2.0–2.2 A and AA rules. */
const AXE_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

for (const route of ROUTES) {
  test.describe(`page ${route.path}`, () => {
    test.beforeEach(async ({ page }) => {
      const response = await page.goto(route.path);
      expect(response?.status()).toBe(200);
    });

    test('has the expected document structure', async ({ page }) => {
      const html = page.locator('html');
      await expect(html).toHaveAttribute('lang', 'en');
      await expect(html).toHaveAttribute('data-theme', route.theme);

      await expect(page).toHaveTitle(/\S/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        'href',
        `${SITE_ORIGIN}${route.path}`,
      );

      // Fixture builds are never indexed. Placeholders and pages whose content
      // is not published yet are not indexed either.
      const robots = page.locator('meta[name="robots"]');
      if (isFixtureBuild(test.info())) {
        await expect(robots).toHaveAttribute('content', 'noindex, nofollow');
      } else if (route.placeholder || (await page.locator('[data-empty-state]').count()) > 0) {
        await expect(robots).toHaveAttribute('content', 'noindex');
      } else {
        // Indexable once published; never more than one robots directive.
        expect(await robots.count()).toBeLessThanOrEqual(1);
      }

      // Exactly one of each landmark and exactly one h1.
      await expect(page.getByRole('banner')).toHaveCount(1);
      await expect(page.getByRole('main')).toHaveCount(1);
      await expect(page.getByRole('contentinfo')).toHaveCount(1);
      await expect(page.getByRole('navigation', { name: 'Primary' })).toHaveCount(1);
      await expect(page.locator('h1')).toHaveCount(1);
    });

    test('has no horizontal overflow', async ({ page }) => {
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('has no serious or critical accessibility violations', async ({ page }) => {
      const results = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
      const blocking = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(blocking.map((v) => `${v.id}: ${v.help} (${String(v.nodes.length)} node(s))`)).toEqual(
        [],
      );
    });
  });
}

test('serves the custom favicon', async ({ request }) => {
  const response = await request.get('/favicon.svg');
  expect(response.status()).toBe(200);
});
