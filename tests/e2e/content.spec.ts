/**
 * Content-driven sections, checked against the fixture build: sections render
 * from data, in the provider's order, with drafts excluded. The contact page
 * uses site config, so it is checked against both builds.
 */
import { expect, test, type Page } from '@playwright/test';
import { isFixtureBuild } from './content-source';

const headingTexts = (page: Page, selector: string): Promise<string[]> =>
  page.locator(selector).allInnerTexts();

test.describe('with fixture content', () => {
  test.beforeEach(() => {
    test.skip(!isFixtureBuild(test.info()), 'Needs the fixture build.');
  });

  test('homepage renders each section from content, in order', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toHaveText('Mahip Kaushal');
    await expect(page.getByText('Fixture headline.', { exact: false })).toBeVisible();

    expect(await headingTexts(page, 'main h2')).toEqual([
      'Engineering domains',
      'Selected work',
      'Capabilities by domain',
      'Career',
      'Get in touch',
    ]);

    const atlas = page.locator('#atlas');
    expect(await headingTexts(page, '#atlas h3')).toEqual([
      'Fixture Domain Alpha',
      'Fixture Domain Beta',
      'Fixture Domain Delta',
      'Fixture Domain Epsilon',
    ]);
    await expect(atlas.getByRole('link', { name: 'Open the full atlas' })).toHaveAttribute(
      'href',
      '/atlas/',
    );

    // Featured items follow featuredOrder; drafts never appear.
    expect(await headingTexts(page, '#work h3')).toEqual([
      'Fixture Work Item One',
      'Fixture Work Item Two',
    ]);
    // Cards state the primary domain, attribution, and one contribution.
    const firstCard = page.locator('#work li').first();
    await expect(firstCard).toContainText('Fixture Domain Alpha');
    await expect(firstCard).toContainText(
      'Backend owner and integrator at Example Organisation (fixture), for Example Client (fixture)',
    );
    await expect(firstCard).toContainText(
      'Placeholder sentence describing one specific contribution.',
    );
    await expect(page.locator('main')).not.toContainText('draft');

    expect(await headingTexts(page, '#career h3')).toEqual([
      'Fixture Role (current)',
      'Fixture Role (previous)',
    ]);
  });

  test('experience lists roles most recent first with consistent dates', async ({ page }) => {
    await page.goto('/experience/');

    expect(await headingTexts(page, 'main h2')).toEqual([
      'Fixture Role (current)',
      'Fixture Role (previous)',
    ]);

    const current = page.getByRole('article', { name: 'Fixture Role (current)' });
    await expect(current).toContainText('Jan 2022');
    await expect(current).toContainText('Present');
    await expect(current.locator('time')).toHaveAttribute('datetime', '2022-01');
    await expect(current).toContainText('Example City · Remote');

    const previous = page.getByRole('article', { name: 'Fixture Role (previous)' });
    const datetimes = await previous
      .locator('time')
      .evaluateAll((times) => times.map((time) => time.getAttribute('datetime')));
    expect(datetimes).toEqual(['2018-06', '2021-12']);
  });

  test('about renders the profile body with a correct heading outline', async ({ page }) => {
    await page.goto('/about/');

    await expect(page.locator('h1')).toHaveText('About');
    expect(await headingTexts(page, 'main h2')).toEqual(['Background', 'Working approach']);
    await expect(page.locator('[data-empty-state]')).toHaveCount(0);
  });
});

test('contact lists every approved channel', async ({ page }) => {
  await page.goto('/contact/');

  const main = page.getByRole('main');
  await expect(main.getByRole('link')).toHaveCount(3);
  await expect(main.getByRole('link', { name: /^Email/ })).toHaveAttribute(
    'href',
    'mailto:mahipkaushal2905@gmail.com',
  );
  for (const name of [/^LinkedIn/, /^GitHub/]) {
    // rel="me" lets profile sites verify these as the owner's identities.
    await expect(main.getByRole('link', { name })).toHaveAttribute('rel', 'me');
  }
});
