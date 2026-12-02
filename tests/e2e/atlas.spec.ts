/**
 * Engineering Atlas and domain pages, against the fixture build: the map, the
 * selector, and the cards carry the same domains; hover, selection, keyboard,
 * touch, and no-JavaScript use all work; every domain destination exists.
 *
 * Fixture atlas: Alpha and Beta share a project (Work Item One), so they are
 * the only connected pair; Delta and Epsilon share no projects (standalone
 * row); Gamma is a draft and must not appear.
 */
import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { isFixtureBuild } from './content-source';

const DOMAINS = [
  { slug: 'fixture-domain-alpha', title: 'Fixture Domain Alpha' },
  { slug: 'fixture-domain-beta', title: 'Fixture Domain Beta' },
  { slug: 'fixture-domain-delta', title: 'Fixture Domain Delta' },
  { slug: 'fixture-domain-epsilon', title: 'Fixture Domain Epsilon' },
] as const;

/** The atlas map is shown from the `md` breakpoint (768px) up; below it, the selector. */
const showsMap = (page: Page): boolean => (page.viewportSize()?.width ?? 0) >= 768;

const attrs = (page: Page, selector: string, name: string): Promise<(string | null)[]> =>
  page.locator(selector).evaluateAll((els, n) => els.map((el) => el.getAttribute(n)), name);

const node = (page: Page, slug: string) => page.locator(`#atlas-map [data-node="${slug}"]`);
const panel = (page: Page, slug: string) => page.locator(`[data-panel="${slug}"]`);
const card = (page: Page, slug: string) => page.locator(`[data-domain-card="${slug}"]`);
const opacity = (page: Page, slug: string): Promise<string> =>
  node(page, slug).evaluate((el) => getComputedStyle(el).opacity);

test.describe('Engineering Atlas', () => {
  test.beforeEach(async ({ page }) => {
    test.skip(!isFixtureBuild(test.info()), 'Needs the fixture build.');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/atlas/');
  });

  test('map, selector, and cards show the same domains', async ({ page }) => {
    const anchors = DOMAINS.map((d) => `#domain-${d.slug}`);
    expect(await page.locator('#atlas-domains-title ~ ul h3').allInnerTexts()).toEqual(
      DOMAINS.map((d) => d.title),
    );
    expect(await attrs(page, '#atlas-domains-title ~ ul h3 a', 'href')).toEqual(
      DOMAINS.map((d) => `/domains/${d.slug}/`),
    );
    expect(await attrs(page, '#atlas-map [data-node]', 'href')).toEqual(anchors);
    expect(await attrs(page, 'nav[aria-label="Choose a domain"] a', 'href')).toEqual(anchors);

    // Lines come only from shared projects; unconnected domains have no neighbours.
    expect(await attrs(page, '#atlas-map [data-edge]', 'data-ends')).toEqual([
      'fixture-domain-alpha fixture-domain-beta',
    ]);
    expect(await attrs(page, '#atlas-map [data-node]', 'data-near')).toEqual([
      'fixture-domain-beta',
      'fixture-domain-alpha',
      '',
      '',
    ]);
    await expect(page.locator('main')).not.toContainText('Gamma');

    // Only one of map and selector shows, by width.
    const selector = page.getByRole('navigation', { name: 'Choose a domain' });
    if (showsMap(page)) {
      await expect(page.locator('#atlas-map')).toBeVisible();
      await expect(selector).toBeHidden();
      await expect(page.locator('#atlas-map')).toContainText(
        'No shared projects with other domains',
      );
    } else {
      await expect(page.locator('#atlas-map')).toBeHidden();
      await expect(selector).toBeVisible();
    }
  });

  test('the overview defines and counts domains, projects, and connections', async ({ page }) => {
    const overview = panel(page, '');
    const value = (label: string) =>
      overview
        .locator('dl > div')
        .filter({ has: page.getByText(label, { exact: true }) })
        .locator('dd')
        .first();
    await expect(value('Domains')).toHaveText('4');
    await expect(value('Projects')).toHaveText('2');
    await expect(value('Cross-domain connections')).toHaveText('1');
    await expect(overview).toContainText('Each project counted once, under its primary domain.');
  });

  test('cards state the work without repeating relationships', async ({ page }) => {
    const beta = card(page, 'fixture-domain-beta');
    await expect(beta).toContainText('1 project · 1 related');
    await expect(beta).not.toContainText('Fixture Domain Alpha');
    await expect(card(page, 'fixture-domain-epsilon')).toContainText('No published projects yet');
  });

  test('hovering a domain shows its tooltip and fades unrelated domains', async ({ page }) => {
    test.skip(!showsMap(page) || Boolean(test.info().project.use.hasTouch), 'Needs a pointer.');
    await node(page, 'fixture-domain-beta').hover();
    const tooltip = page.locator('[data-tooltip="fixture-domain-beta"]');
    await expect(tooltip).toBeVisible();
    await expect(tooltip).toContainText('1 project · 1 related');
    await expect(tooltip).toContainText('Fixture Work Item Two');
    expect(await opacity(page, 'fixture-domain-delta')).toBe('0.25');
    expect(await opacity(page, 'fixture-domain-alpha')).toBe('1');
  });

  test('clicking a domain selects it; clicking empty space clears it', async ({ page }) => {
    test.skip(!showsMap(page), 'The map is hidden at this width.');
    await node(page, 'fixture-domain-beta').click();

    await expect(panel(page, 'fixture-domain-beta')).toBeVisible();
    await expect(panel(page, 'fixture-domain-beta')).toContainText('Fixture Work Item Two');
    await expect(panel(page, 'fixture-domain-beta')).toContainText(
      'Fixture Domain Alpha through Fixture Work Item One',
    );
    await expect(node(page, 'fixture-domain-beta')).toHaveAttribute('aria-current', 'true');
    await expect(card(page, 'fixture-domain-beta')).toHaveAttribute('data-selected', '');
    await expect(card(page, 'fixture-domain-beta')).toContainText('Selected');
    await expect(page).toHaveURL(/#domain-fixture-domain-beta$/);
    expect(await opacity(page, 'fixture-domain-delta')).toBe('0.25');

    await page.locator('#atlas-map [data-map-background]').click({ position: { x: 4, y: 4 } });
    await expect(panel(page, '')).toBeVisible();
    await expect(panel(page, 'fixture-domain-beta')).toBeHidden();
    await expect(node(page, 'fixture-domain-beta')).not.toHaveAttribute('aria-current');
    await expect(card(page, 'fixture-domain-beta')).not.toHaveAttribute('data-selected');
    await expect(page).toHaveURL(/\/atlas\/$/);
  });

  test('the keyboard selects with Space or Enter and clears with Escape', async ({ page }) => {
    test.skip(!showsMap(page), 'The map is hidden at this width.');
    const beta = node(page, 'fixture-domain-beta');
    for (let i = 0; i < 40 && !(await beta.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press('Tab');
    }
    await expect(beta).toBeFocused();

    await page.keyboard.press('Space');
    await expect(panel(page, 'fixture-domain-beta')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(panel(page, '')).toBeVisible();
    await page.keyboard.press('Enter');
    await expect(panel(page, 'fixture-domain-beta')).toBeVisible();
    await expect(page).toHaveURL(/\/atlas\/#domain-fixture-domain-beta$/);
  });

  test('the selector chooses a domain on small screens', async ({ page }) => {
    test.skip(showsMap(page), 'The selector is for small screens.');
    const chip = page
      .getByRole('navigation', { name: 'Choose a domain' })
      .getByRole('link', { name: /Fixture Domain Delta/ });
    if (test.info().project.use.hasTouch) await chip.tap();
    else await chip.click();
    await expect(chip).toHaveAttribute('aria-current', 'true');
    await expect(panel(page, 'fixture-domain-delta')).toBeVisible();
    await expect(card(page, 'fixture-domain-delta')).toHaveAttribute('data-selected', '');
  });

  test('a selection is restored from the URL and links to the domain page', async ({ page }) => {
    await page.goto('/atlas/#domain-fixture-domain-delta');
    const selected = panel(page, 'fixture-domain-delta');
    await expect(selected).toBeVisible();
    await selected.getByRole('link', { name: 'Explore domain' }).click();
    await expect(page).toHaveURL(/\/domains\/fixture-domain-delta\/$/);
  });

  test('a card opens its domain page', async ({ page }) => {
    const link = card(page, 'fixture-domain-epsilon').getByRole('link');
    if (test.info().project.use.hasTouch) await link.tap();
    else await link.click();
    await expect(page).toHaveURL(/\/domains\/fixture-domain-epsilon\/$/);
  });
});

test.describe('Engineering Atlas without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('map links jump to cards and cards link to domain pages', async ({ page }) => {
    test.skip(!isFixtureBuild(test.info()), 'Needs the fixture build.');
    await page.goto('/atlas/');
    await expect(panel(page, '')).toBeVisible();
    await expect(panel(page, 'fixture-domain-beta')).toBeHidden();
    if (showsMap(page)) {
      await node(page, 'fixture-domain-beta').click();
      await expect(page).toHaveURL(/#domain-fixture-domain-beta$/);
    }
    await card(page, 'fixture-domain-beta').getByRole('link').click();
    await expect(page).toHaveURL(/\/domains\/fixture-domain-beta\/$/);
  });
});

test.describe('domain pages', () => {
  test.beforeEach(() => {
    test.skip(!isFixtureBuild(test.info()), 'Needs the fixture build.');
  });

  test('show primary work, related work, and related domains', async ({ page }) => {
    await page.goto('/domains/fixture-domain-beta/');
    await expect(page.locator('h1')).toHaveText('Fixture Domain Beta');
    expect(await page.locator('#work h3').allInnerTexts()).toEqual(['Fixture Work Item Two']);
    expect(await page.locator('#related-work h3').allInnerTexts()).toEqual([
      'Fixture Work Item One',
    ]);
    expect(await attrs(page, '#related-domains a', 'href')).toEqual([
      '/domains/fixture-domain-alpha/',
    ]);
  });

  test('leave out empty sections', async ({ page }) => {
    await page.goto('/domains/fixture-domain-epsilon/');
    await expect(page.locator('#work')).toHaveCount(0);
    await expect(page.locator('#related-work')).toHaveCount(0);
    await expect(page.locator('#related-domains')).toHaveCount(0);
    await expect(page.locator('#capabilities')).toHaveCount(0);
  });

  test('link back to the atlas', async ({ page }) => {
    await page.goto('/domains/fixture-domain-alpha/');
    await page.getByRole('link', { name: 'Back to the atlas' }).click();
    await expect(page).toHaveURL(/\/atlas\/$/);
  });

  test('do not exist for draft domains', async ({ request }) => {
    const response = await request.get('/domains/fixture-domain-gamma/');
    expect(response.status()).toBe(404);
  });

  for (const { slug } of DOMAINS) {
    test(`/domains/${slug}/ is accessible and fits the viewport`, async ({ page }) => {
      await page.goto(`/domains/${slug}/`);
      await expect(page.locator('h1')).toHaveCount(1);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const blocking = results.violations.filter(
        (v) => v.impact === 'serious' || v.impact === 'critical',
      );
      expect(blocking.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
