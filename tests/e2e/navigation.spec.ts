/**
 * Navigation behaviour: skip link, primary navigation (inline and mobile
 * popover), current-page indication, footer contact links, and reduced motion.
 */
import { expect, test, type Page } from '@playwright/test';
import { CONTACT_LINKS, PRIMARY_NAV } from '../../src/config/site';

/** Below this width the primary nav collapses into the "Menu" popover (48rem). */
const MOBILE_NAV_MAX_WIDTH = 767;

/** The homepage intentionally keeps only its four highest-priority links. */
const HOME_NAV = PRIMARY_NAV.filter((item) =>
  ['Work', 'Atlas', 'About', 'Contact'].includes(item.label),
);

function isMobileNav(page: Page): boolean {
  return (page.viewportSize()?.width ?? Number.POSITIVE_INFINITY) <= MOBILE_NAV_MAX_WIDTH;
}

const primaryNav = (page: Page) => page.getByRole('navigation', { name: 'Primary' });
const menuButton = (page: Page) => primaryNav(page).getByRole('button', { name: 'Menu' });

/**
 * The browser derives the Menu button's expanded state from `popovertarget`;
 * there is no aria-expanded attribute in the DOM. Read it from Chromium's
 * accessibility tree, which is what assistive technology receives.
 */
async function menuExpandedState(page: Page): Promise<boolean | undefined> {
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = (await cdp.send('Accessibility.getFullAXTree')) as {
    nodes: {
      role?: { value?: unknown };
      name?: { value?: unknown };
      properties?: { name: string; value: { value?: unknown } }[];
    }[];
  };
  await cdp.detach();
  const button = nodes.find((n) => n.role?.value === 'button' && n.name?.value === 'Menu');
  const expanded = button?.properties?.find((p) => p.name === 'expanded')?.value.value;
  return typeof expanded === 'boolean' ? expanded : undefined;
}

test.describe('skip link', () => {
  test('is the first focus stop and moves focus to main content', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Tab');

    const skip = page.getByRole('link', { name: 'Skip to content' });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();

    await page.keyboard.press('Enter');
    await expect(page.locator('#main-content')).toBeFocused();
  });
});

test.describe('primary navigation (wide viewports)', () => {
  test.beforeEach(({ page }) => {
    test.skip(isMobileNav(page), 'Inline navigation is shown at 48rem and wider.');
  });

  test('shows the compact homepage links inline and hides the menu button', async ({ page }) => {
    await page.goto('/');
    await expect(menuButton(page)).toBeHidden();
    for (const item of HOME_NAV) {
      await expect(primaryNav(page).getByRole('link', { name: item.label })).toBeVisible();
    }
    await expect(primaryNav(page).getByRole('link', { name: 'Experience' })).toHaveCount(0);
    await expect(primaryNav(page).getByRole('link', { name: 'Lab' })).toHaveCount(0);
  });

  test('interior pages retain every navigation link and mark the current page', async ({
    page,
  }) => {
    await page.goto('/about/');
    for (const item of PRIMARY_NAV) {
      const link = primaryNav(page).getByRole('link', { name: item.label });
      await link.click();
      await expect(page).toHaveURL(item.href);
      await expect(primaryNav(page).getByRole('link', { name: item.label })).toHaveAttribute(
        'aria-current',
        'page',
      );
      await expect(primaryNav(page).locator('[aria-current]')).toHaveCount(1);
    }
  });

  test('wordmark returns to the homepage', async ({ page }) => {
    await page.goto('/about/');
    await page.getByRole('banner').getByRole('link', { name: 'Mahip Kaushal' }).click();
    await expect(page).toHaveURL('/');
  });
});

test.describe('primary navigation (mobile menu)', () => {
  test.beforeEach(({ page }) => {
    test.skip(!isMobileNav(page), 'The menu button is only used below 48rem.');
  });

  test('links are hidden until the menu is opened by touch', async ({ page }) => {
    await page.goto('/');
    const firstLink = primaryNav(page).getByRole('link', { name: HOME_NAV[0]?.label ?? '' });

    await expect(menuButton(page)).toBeVisible();
    await expect(firstLink).toBeHidden();
    expect(await menuExpandedState(page)).toBe(false);

    await menuButton(page).tap();
    await expect(firstLink).toBeVisible();
    expect(await menuExpandedState(page)).toBe(true);

    for (const item of HOME_NAV) {
      await expect(primaryNav(page).getByRole('link', { name: item.label })).toBeVisible();
    }
  });

  test('is fully operable by keyboard', async ({ page }) => {
    await page.goto('/');
    await menuButton(page).focus();
    await page.keyboard.press('Enter');

    const links = primaryNav(page).getByRole('link');
    await expect(links.first()).toBeVisible();

    // Focus moves from the button into the menu, in order.
    await page.keyboard.press('Tab');
    await expect(links.first()).toBeFocused();

    // Escape closes the menu and returns focus to the button.
    await page.keyboard.press('Escape');
    await expect(links.first()).toBeHidden();
    await expect(menuButton(page)).toBeFocused();
    expect(await menuExpandedState(page)).toBe(false);
  });

  test('navigates and marks the current page', async ({ page }) => {
    const target = HOME_NAV[1];
    if (target === undefined) throw new Error('PRIMARY_NAV needs at least two items.');

    await page.goto('/');
    await menuButton(page).tap();
    await primaryNav(page).getByRole('link', { name: target.label }).tap();
    await expect(page).toHaveURL(target.href);

    await menuButton(page).tap();
    await expect(primaryNav(page).getByRole('link', { name: target.label })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });
});

test.describe('footer', () => {
  test('lists the approved contact links', async ({ page }) => {
    await page.goto('/');
    const footer = page.getByRole('contentinfo');

    for (const link of CONTACT_LINKS) {
      const anchor = footer.getByRole('link', { name: link.label, exact: true });
      await expect(anchor).toHaveAttribute('href', link.href);
      if (link.kind === 'profile') {
        await expect(anchor).toHaveAttribute('rel', 'me');
      }
    }
    await expect(footer).toContainText(`© ${String(new Date().getFullYear())}`);
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('collapses transitions to (effectively) zero', async ({ page }) => {
    await page.goto('/');
    const duration = await page
      .getByRole('contentinfo')
      .getByRole('link')
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration);
    for (const part of duration.split(',')) {
      expect(Number.parseFloat(part)).toBeLessThanOrEqual(0.001);
    }
  });
});
