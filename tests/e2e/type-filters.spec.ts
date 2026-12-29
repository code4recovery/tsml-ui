import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

test.use({ timezoneId: 'America/New_York' });

const meeting = (name: string, types: string[], day: number) => ({
  day,
  formatted_address: '1 Water St, Vineyard Haven, MA 02568, USA',
  location: 'Steamship Terminal',
  name,
  regions: [day === 1 ? 'North' : 'South'],
  slug: name.toLowerCase(),
  time: '09:00',
  timezone: 'America/New_York',
  types,
});

const MEETINGS = [
  meeting('Alpha', ['O', 'W', 'D', 'EN'], 1),
  meeting('Bravo', ['O', 'Y', 'B', 'S'], 2),
  meeting('Charlie', ['C', 'M', 'D', 'EN'], 3),
];

const names = (page: Page) => page.locator('td.tsml-name');

async function load(page: Page, query = '', type_groups: unknown = 'aa') {
  await page.addInitScript(
    config => Object.assign(window, { tsml_react_config: config }),
    { type_groups }
  );
  await page.route('http://tsml.e2e.test/**', route =>
    route.fulfill({ json: MEETINGS })
  );
  await page.goto(`/tests/e2e/fixture.html#/${query}`);
  await expect(names(page).first()).toBeVisible({ timeout: 15000 });
}

const openTypes = (page: Page) => page.locator('button#type').click();

test('selects several types without closing the menu', async ({ page }) => {
  await load(page);
  await openTypes(page);

  await page.getByRole('button', { name: 'Communities' }).click();
  await page.getByRole('checkbox', { name: 'Women' }).check();
  await expect(names(page)).toHaveCount(1);

  // any within a group
  await page.getByRole('checkbox', { name: 'Young People' }).check();
  await expect(names(page)).toHaveCount(2);

  // all across groups
  await page.getByRole('button', { name: 'Language' }).click();
  await page.getByRole('checkbox', { name: 'English' }).check();
  await expect(names(page)).toHaveCount(1);
  await expect(page.locator('button#type')).toHaveText('Types (3)');
  await expect(
    page.getByRole('heading', { name: 'Meetings', exact: true })
  ).toBeVisible();
  await expect(page).toHaveTitle(/Women/);
  await expect(page.locator('.tsml-filter-group')).toHaveCount(2);
  await expect(page.locator('.tsml-filter-or')).toHaveText('OR');
  await expect(page.locator('.tsml-filter-and')).toHaveText('AND');

  await page.getByRole('checkbox', { name: 'English' }).press('Escape');
  await expect(page.getByRole('checkbox', { name: 'English' })).toBeHidden();
  await expect(page.locator('button#type')).toBeFocused();
});

test('is a single list by default, matching all types', async ({ page }) => {
  await load(page, '', null);
  await openTypes(page);
  await expect(page.locator('button#type + div [aria-expanded]')).toHaveCount(
    0
  );
  await page.getByRole('checkbox', { name: 'Women' }).check();
  await expect(names(page)).toHaveCount(1);
  await page.getByRole('checkbox', { name: 'Young People' }).check();
  await expect(names(page)).toHaveCount(0);
  await expect(page.locator('.tsml-filter-group')).toHaveCount(2);
  await expect(page.locator('.tsml-filter-or')).toHaveCount(0);
  await expect(page.locator('.tsml-filter-and')).toHaveText('AND');
});

test('keeps grouped chips within a narrow viewport', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await load(page, '?type=women/young-people/english&weekday=monday/tuesday');

  const toggle = page.getByRole('button', { name: '5 active filters' });
  const expression = page.locator('.tsml-filter-expression');
  const clear = page.getByRole('button', { name: 'Clear all' });

  // collapsed by default on mobile
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(expression).toBeHidden();
  await expect(clear).toBeVisible();

  // expand using the keyboard
  await toggle.press('Enter');
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(expression).toBeVisible();
  await expect(page.locator('.tsml-filter-or')).toHaveCount(2);
  await expect(page.locator('.tsml-filter-and')).toHaveCount(2);

  const fits = await expression.evaluate(element => {
    const bounds = element.getBoundingClientRect();
    return (
      bounds.left >= 0 &&
      bounds.right <= window.innerWidth &&
      element.scrollWidth <= element.clientWidth
    );
  });

  expect(fits).toBe(true);
  await expect(clear).toBeVisible();

  // collapse again
  await toggle.press('Enter');
  await expect(expression).toBeHidden();

  // desktop always displays the full expression
  await page.setViewportSize({ width: 1024, height: 800 });
  await expect(toggle).toBeHidden();
  await expect(expression).toBeVisible();

  // restore the mobile layout
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(toggle).toBeVisible();
  await expect(expression).toBeHidden();

  // clearing remains available while collapsed
  await clear.click();
  await expect(names(page)).toHaveCount(3);
  await expect(toggle).toBeHidden();
});

test('shows up to three selected filters on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await load(page, '?type=women/young-people/english');

  await expect(page.locator('.tsml-filter-toggle')).toBeHidden();
  await expect(page.locator('.tsml-filter-expression')).toBeVisible();
  await expect(page.locator('.tsml-chip')).toHaveCount(3);

  await page.getByRole('button', { name: 'Remove Young People' }).click();
  await expect(page.locator('.tsml-chip')).toHaveCount(2);
});

test('supports custom groups', async ({ page }) => {
  await load(page, '', { Focus: ['W', 'Y'] });
  await openTypes(page);
  await page.getByRole('button', { name: 'Focus' }).click();
  await page.getByRole('checkbox', { name: 'Women' }).check();
  await page.getByRole('checkbox', { name: 'Young People' }).check();
  await expect(names(page)).toHaveCount(2);
  await page.getByRole('button', { name: 'Other' }).click();
  await expect(page.getByRole('checkbox', { name: 'English' })).toBeVisible();
});

test('keeps both selections when clicking quickly', async ({ page }) => {
  await load(page);
  await openTypes(page);
  await page.evaluate(() => {
    const boxes = document.querySelectorAll<HTMLInputElement>(
      '#tsml-ui input[type="checkbox"]'
    );
    boxes[0].click();
    boxes[1].click();
  });
  await expect(page.getByRole('checkbox', { checked: true })).toHaveCount(2);
  await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(2);
});

test('opens groups that contain a selection from the URL', async ({ page }) => {
  await load(page, '?type=women');
  await openTypes(page);
  await expect(page.getByRole('checkbox', { name: 'Women' })).toBeChecked();

  // options are stacked, and don't push the menu off the screen
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const tops = await page
    .getByRole('group', { name: 'Communities' })
    .getByRole('checkbox')
    .evaluateAll(boxes => boxes.map(box => box.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(3);
});

test('menu width stays the same as groups expand', async ({ page }) => {
  await load(page);
  await openTypes(page);
  const width = () =>
    page
      .locator('button#type + .tsml-dropdown')
      .evaluate(menu => menu.getBoundingClientRect().width);
  const before = await width();
  for (const name of ['Format', 'Communities', 'Language']) {
    await page.getByRole('button', { name }).click();
    expect(await width()).toBe(before);
  }
});

test('removes one filter, then clears the rest', async ({ page }) => {
  await load(page, '?type=women/discussion&weekday=monday&search=alpha');
  await expect(names(page)).toHaveCount(1);

  await page.getByRole('button', { name: 'Remove Women' }).click();
  await expect(page).toHaveURL(/type=discussion/);
  await expect(page).not.toHaveURL(/women/);

  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(names(page)).toHaveCount(3);
  await expect(page.getByRole('searchbox')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Clear all' })).toBeHidden();
  await expect(page).toHaveURL(/#\/$/);
});

test('can recover when nothing matches', async ({ page }) => {
  await load(page);
  await page.getByRole('searchbox').fill('nonexistent');
  await expect(page.getByText('No meetings were found')).toBeVisible();
  await page.getByRole('button', { name: 'Clear all' }).click();
  await expect(names(page)).toHaveCount(3);
});

test('open menu has no detectable a11y violations', async ({ page }) => {
  await load(page, '?type=women');
  await openTypes(page);
  // let the button's hover transition finish before checking contrast
  await page.mouse.move(0, 0);
  await page.waitForTimeout(300);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(violations).toEqual([]);
});
