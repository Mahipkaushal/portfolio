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

  test('homepage renders the search-first layout without content sections', async ({ page }) => {
    await page.goto('/');

    await expect(page.locator('h1')).toHaveText('Mahip Kaushal');
    await expect(
      page.getByText('Explore my projects, experience, and engineering notes.'),
    ).toBeVisible();

    const search = page.getByRole('search');
    await expect(search).toBeVisible();
    await expect(search).toHaveAttribute('action', '/search/');
    await expect(search).toHaveAttribute('method', 'get');
    await expect(search.getByRole('searchbox', { name: 'Search this portfolio' })).toHaveAttribute(
      'name',
      'q',
    );
    await expect(search.getByRole('button', { name: 'Search' })).toBeVisible();

    await expect(page.getByRole('link', { name: 'Explore the Engineering Atlas' })).toHaveAttribute(
      'href',
      '/atlas/',
    );
    await expect(page.getByRole('link', { name: 'Browse selected work' })).toHaveAttribute(
      'href',
      '/work/',
    );

    // The old content-led sections are intentionally no longer on the homepage.
    await expect(page.locator('#atlas, #work, #career')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('Fixture headline.');
    await expect(page.locator('main')).not.toContainText('draft');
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
