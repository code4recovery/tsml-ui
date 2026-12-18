import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { getTypesForLanguage } from '@code4recovery/spec';

import type { JSONData } from '../../src/types';
import {
  languageMeeting,
  multilingualMeetings,
} from '../fixtures/meeting-languages';

test.use({ locale: 'en-US', timezoneId: 'UTC' });

const allNames = multilingualMeetings().map(meeting => meeting.name!);
const spanishNames = ['Spanish Women Group', 'Bilingual Women Group'];
const englishNames = [
  'English Open Group',
  'English Women Group',
  'Bilingual Women Group',
];
const eitherNames = [
  'English Open Group',
  'English Women Group',
  ...spanishNames,
];
const noResults = 'No meetings were found matching the selected criteria.';

async function openFinder(
  page: Page,
  options: {
    meetings?: JSONData[];
    query?: string;
    config?: Record<string, unknown>;
  } = {}
) {
  await page.addInitScript(
    config => {
      Object.assign(window, { tsml_react_config: config });
    },
    { language: 'en', flags: [], ...options.config }
  );
  await page.route('http://tsml.e2e.test/**', route =>
    route.fulfill({
      json: options.meetings ?? multilingualMeetings(),
    })
  );
  await page.goto(
    `/tests/e2e/fixture.html#/${options.query ? `?${options.query}` : ''}`
  );
  await expect(page.getByRole('searchbox')).toBeVisible();
}

const trigger = (page: Page, filter: string) => page.locator(`#${filter}`);
const menu = (page: Page, filter: string) =>
  filter === 'language'
    ? page.locator('#type + .tsml-dropdown .tsml-dropdown__language-options')
    : page.locator(`#${filter} + .tsml-dropdown`);

const languageToggle = (page: Page) =>
  menu(page, 'type').locator('.tsml-dropdown__submenu-toggle');

async function openDropdown(page: Page, filter: string) {
  const parent = filter === 'language' ? 'type' : filter;
  if ((await trigger(page, parent).getAttribute('aria-expanded')) !== 'true') {
    await trigger(page, parent).click();
  }
  if (
    filter === 'language' &&
    (await languageToggle(page).getAttribute('aria-expanded')) !== 'true'
  ) {
    await languageToggle(page).click();
  }
}

function option(page: Page, filter: string, label: string) {
  // Scope ordinary type options to the main list, not the language submenu.
  const selector =
    filter === 'type'
      ? ':scope > .tsml-dropdown__item > .tsml-dropdown__button'
      : '.tsml-dropdown__button';
  return menu(page, filter)
    .locator(selector)
    .filter({
      has: page.getByText(label, { exact: true }),
    });
}

async function select(
  page: Page,
  filter: string,
  label: string,
  multi = false
) {
  await openDropdown(page, filter);
  await option(page, filter, label).click(
    multi ? { modifiers: ['Control'] } : {}
  );
}

async function clear(page: Page, filter: string, label: string) {
  await openDropdown(page, filter);
  await menu(page, filter)
    .getByRole('button', { name: label, exact: true })
    .click();
}

const params = (page: Page) =>
  new URLSearchParams(new URL(page.url()).hash.split('?')[1] ?? '');

async function expectMeetings(page: Page, names: string[]) {
  if (!names.length) {
    await expect(page.getByText(noResults, { exact: true })).toBeVisible();
  }
  // Exact list comparison also detects duplicate bilingual meetings.
  await expect
    .poll(async () =>
      (await page.locator('td.tsml-name a').allTextContents()).sort()
    )
    .toEqual([...names].sort());
}

test.describe('meeting language filter', () => {
  test('shows available languages with correct counts in a Types submenu', async ({
    page,
  }) => {
    await openFinder(page);
    await expectMeetings(page, allNames);
    await expect(trigger(page, 'language')).toHaveCount(0);
    await expect(trigger(page, 'type')).toHaveText('Any Type');
    await openDropdown(page, 'type');
    await expect(languageToggle(page)).toHaveText('Language');
    await expect(languageToggle(page)).toHaveAttribute(
      'aria-expanded',
      'false'
    );
    await expect(menu(page, 'language')).toBeHidden();
    await openDropdown(page, 'language');
    await expect(menu(page, 'language')).toBeVisible();
    await expect(option(page, 'language', 'English')).toHaveText(/English\s*3/);
    await expect(option(page, 'language', 'French')).toHaveText(/French\s*1/);
    await expect(option(page, 'language', 'Spanish')).toHaveText(/Spanish\s*2/);
    await expect(
      menu(page, 'language').locator('.tsml-dropdown__button')
    ).toHaveCount(4);
    await expect(menu(page, 'type')).toBeVisible();
    for (const label of ['English', 'French', 'Spanish']) {
      await expect(option(page, 'type', label)).toHaveCount(0);
    }
    await expect(option(page, 'type', 'Women')).toBeVisible();
  });

  test('combines filters and clears them independently', async ({ page }) => {
    await openFinder(page);
    await select(page, 'language', 'Spanish');
    await expectMeetings(page, spanishNames);
    expect(params(page).get('language')).toBe('S');
    expect(params(page).has('type')).toBe(false);
    await expect(trigger(page, 'type')).toHaveText('Spanish');
    await select(page, 'type', 'Women');
    await expectMeetings(page, spanishNames);
    expect(params(page).get('type')).toBe('women');
    expect(params(page).get('language')).toBe('S');
    await expect(trigger(page, 'type')).toHaveText('Women + Spanish');
    await openDropdown(page, 'language');
    await expect(option(page, 'language', 'Spanish')).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Spanish'
    );
    await clear(page, 'language', 'Any Language');
    await expectMeetings(page, ['English Women Group', ...spanishNames]);
    expect(params(page).has('language')).toBe(false);
    expect(params(page).get('type')).toBe('women');
    await clear(page, 'type', 'Any Type');
    await expectMeetings(page, allNames);

    // Clearing types must also leave the independent language selection intact.
    await select(page, 'type', 'Women');
    await select(page, 'language', 'English');
    await expectMeetings(page, [
      'English Women Group',
      'Bilingual Women Group',
    ]);
    await clear(page, 'type', 'Any Type');
    await expectMeetings(page, englishNames);
    expect(params(page).has('type')).toBe(false);
    expect(params(page).get('language')).toBe('EN');
  });

  test('multi-selects languages using OR without duplicate rows', async ({
    page,
  }) => {
    await openFinder(page);
    await select(page, 'language', 'English');
    await expectMeetings(page, englishNames);
    await select(page, 'language', 'Spanish', true);
    await expectMeetings(page, eitherNames);
    expect(params(page).get('language')).toBe('EN/S');
    await select(page, 'language', 'English', true);
    await expectMeetings(page, spanishNames);
    expect(params(page).get('language')).toBe('S');
  });

  test('retains the selection through reload, detail navigation, and browser history', async ({
    page,
  }) => {
    await openFinder(page);
    await select(page, 'language', 'Spanish');
    await expectMeetings(page, spanishNames);
    await page.reload();
    await expectMeetings(page, spanishNames);
    await page
      .getByRole('link', { name: 'Bilingual Women Group', exact: true })
      .click();
    await expect(
      page.getByRole('link', { name: 'Back to Meetings' })
    ).toBeVisible();
    await expect(
      page.locator('li').filter({ hasText: /^Spanish$/ })
    ).toBeVisible();
    await expect(
      page.locator('li').filter({ hasText: /^English$/ })
    ).toBeVisible();
    expect(params(page).get('language')).toBe('S');
    await page.getByRole('link', { name: 'Back to Meetings' }).click();
    await expectMeetings(page, spanishNames);
    await select(page, 'language', 'English');
    await expectMeetings(page, englishNames);
    await page.goBack();
    await expectMeetings(page, spanishNames);
    await page.goForward();
    await expectMeetings(page, englishNames);
  });

  test('preserves legacy type-based language selection and AND semantics', async ({
    page,
  }) => {
    await openFinder(page, { query: 'type=spanish' });
    await expectMeetings(page, spanishNames);
    await expect(trigger(page, 'type')).toHaveText('Spanish');
    await select(page, 'language', 'English');
    await expectMeetings(page, ['Bilingual Women Group']);
    expect(params(page).get('type')).toBe('spanish');
    await openDropdown(page, 'type');
    await expect(option(page, 'type', 'Spanish')).toBeVisible();
    await clear(page, 'type', 'Any Type');
    await expectMeetings(page, englishNames);
    await openDropdown(page, 'type');
    await expect(option(page, 'type', 'Spanish')).toHaveCount(0);
  });

  test('can recover from a language unavailable in the entire feed', async ({
    page,
  }) => {
    await openFinder(page, {
      query: 'language=FR',
      meetings: [languageMeeting('untagged', 'Untagged Group', [])],
    });
    await expectMeetings(page, []);
    await expect(trigger(page, 'type')).toHaveText('French');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'French'
    );
    await page.getByRole('button', { name: 'Remove French' }).click();
    await expectMeetings(page, ['Untagged Group']);
    await expect(trigger(page, 'language')).toHaveCount(0);
    await expect(languageToggle(page)).toHaveCount(0);
  });

  test('allows clearing a configured default across page reloads', async ({
    page,
  }) => {
    await openFinder(page, { config: { defaults: { language: ['EN'] } } });
    await expectMeetings(page, englishNames);
    await clear(page, 'language', 'Any Language');
    await expectMeetings(page, allNames);
    expect(params(page).get('language')).toBe('');
    await page.reload();
    await expectMeetings(page, allNames);
    await expect(trigger(page, 'type')).toHaveText('Any Type');
  });

  test('allows disabling independent language filtering and retains legacy language options', async ({
    page,
  }) => {
    await openFinder(page, {
      query: 'language=FR',
      config: { filters: ['region', 'weekday', 'time', 'type'] },
    });
    await expectMeetings(page, allNames);
    await expect(trigger(page, 'language')).toHaveCount(0);
    await expect(languageToggle(page)).toHaveCount(0);
    await select(page, 'type', 'Spanish');
    await expectMeetings(page, spanishNames);
    expect(params(page).get('type')).toBe('spanish');
    expect(params(page).has('language')).toBe(false);
  });

  test('honours configured filter ordering', async ({ page }) => {
    await openFinder(page, {
      config: { filters: ['language', 'type', 'region', 'weekday', 'time'] },
    });
    await expectMeetings(page, allNames);
    const order = await page
      .locator('#tsml-ui button[aria-expanded][id]')
      .evaluateAll(buttons => buttons.map(button => button.id));
    expect(order).toEqual(['type', 'region', 'weekday', 'time']);
    await openDropdown(page, 'language');
    await expect(menu(page, 'language')).toBeVisible();
  });

  test('retains code-based URLs in a translated interface', async ({
    page,
  }) => {
    await openFinder(page, { query: 'language=S', config: { language: 'fr' } });
    await expectMeetings(page, spanishNames);
    await expect(trigger(page, 'type')).toHaveText(getTypesForLanguage('fr').S);
    await openDropdown(page, 'language');
    await expect(languageToggle(page)).toHaveText('Langue (1)');
    await expect(
      option(page, 'language', getTypesForLanguage('fr').S)
    ).toHaveAttribute('aria-pressed', 'true');
    expect(params(page).get('language')).toBe('S');
  });

  for (const { label, types } of [
    { label: 'untagged', types: [] },
    { label: 'uniform English', types: ['EN'] },
    { label: 'uniform bilingual', types: ['EN', 'S'] },
  ]) {
    test(`hides a redundant language filter for ${label} feeds`, async ({
      page,
    }) => {
      await openFinder(page, {
        meetings: [
          languageMeeting('a', 'First Group', types),
          languageMeeting('b', 'Second Group', types),
        ],
      });
      await expectMeetings(page, ['First Group', 'Second Group']);
      await expect(trigger(page, 'language')).toHaveCount(0);
      await expect(languageToggle(page)).toHaveCount(0);
    });
  }

  test('shows a useful language filter even if all variation is language-related', async ({
    page,
  }) => {
    await openFinder(page, {
      meetings: [
        languageMeeting('a', 'English Group', ['O', 'EN']),
        languageMeeting('b', 'Spanish Group', ['O', 'S']),
      ],
    });
    await expectMeetings(page, ['English Group', 'Spanish Group']);
    await expect(trigger(page, 'language')).toHaveCount(0);
    await expect(trigger(page, 'type')).toBeVisible();
    await openDropdown(page, 'language');
    await expect(option(page, 'language', 'English')).toBeVisible();
    await expect(option(page, 'language', 'Spanish')).toBeVisible();
    await select(page, 'language', 'Spanish');
    await expectMeetings(page, ['Spanish Group']);
  });

  for (const width of [320, 375, 768, 1024, 1440]) {
    test(`language submenu is usable at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openFinder(page, {
        meetings: [
          ...multilingualMeetings(),
          languageMeeting('asl', 'Sign Language Group', ['O', 'ASL']),
        ],
      });
      await openDropdown(page, 'language');
      await expect(menu(page, 'language')).toBeVisible();
      await expect(
        option(page, 'language', 'American Sign Language')
      ).toBeVisible();
      const bounds = await menu(page, 'type').boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(-1);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
      await select(page, 'language', 'American Sign Language');
      await expectMeetings(page, ['Sign Language Group']);
    });
  }

  test('retains a standalone language dropdown when Types is disabled', async ({
    page,
  }) => {
    await openFinder(page, {
      config: { filters: ['region', 'weekday', 'time', 'language'] },
    });
    await expectMeetings(page, allNames);
    await expect(trigger(page, 'type')).toHaveCount(0);
    await expect(languageToggle(page)).toHaveCount(0);
    await expect(trigger(page, 'language')).toHaveText('Any Language');

    // Use the standalone menu directly, not the nested-menu helpers.
    const standalone = page.locator('#language + .tsml-dropdown');
    await trigger(page, 'language').click();
    await standalone
      .locator('.tsml-dropdown__button')
      .filter({ has: page.getByText('Spanish', { exact: true }) })
      .click();
    await expectMeetings(page, spanishNames);
    expect(params(page).get('language')).toBe('S');
    expect(params(page).has('type')).toBe(false);

    await trigger(page, 'language').click();
    await standalone
      .getByRole('button', { name: 'Any Language', exact: true })
      .click();
    await expectMeetings(page, allNames);
    expect(params(page).has('language')).toBe(false);
  });

  test('supports keyboard expansion and collapse without closing Types', async ({
    page,
  }) => {
    await openFinder(page);
    await expectMeetings(page, allNames);
    await openDropdown(page, 'type');
    const toggle = languageToggle(page);
    const submenu = menu(page, 'language');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(submenu).toBeHidden();

    const controlledId = await toggle.getAttribute('aria-controls');
    expect(controlledId).toBeTruthy();
    await expect(submenu).toHaveAttribute('id', controlledId!);

    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'true');
    await expect(submenu).toBeVisible();
    await expect(trigger(page, 'type')).toHaveAttribute(
      'aria-expanded',
      'true'
    );

    await page.keyboard.press('Tab');
    await expect(
      submenu.getByRole('button', { name: 'Any Language', exact: true })
    ).toBeFocused();

    await toggle.focus();
    await page.keyboard.press('Enter');
    await expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await expect(submenu).toBeHidden();
    await expect(trigger(page, 'type')).toHaveAttribute(
      'aria-expanded',
      'true'
    );
    await page.keyboard.press('Tab');
    expect(
      await submenu.evaluate(node => node.contains(document.activeElement))
    ).toBe(false);
  });

  test('can clear an unavailable language directly from the submenu', async ({
    page,
  }) => {
    await openFinder(page, {
      query: 'language=FR',
      meetings: [languageMeeting('untagged', 'Untagged Group', [])],
    });
    await expectMeetings(page, []);
    await expect(trigger(page, 'type')).toHaveText('French');
    await openDropdown(page, 'language');
    await expect(languageToggle(page)).toHaveText('Language (1)');
    await clear(page, 'language', 'Any Language');
    await expectMeetings(page, ['Untagged Group']);
    expect(params(page).has('language')).toBe(false);
    await expect(languageToggle(page)).toHaveCount(0);
  });

  for (const width of [320, 375]) {
    test(`combined selection label fits the Types button at ${width}px`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await openFinder(page, {
        query: 'type=women&language=ASL/EN/FR/S',
        meetings: [
          ...multilingualMeetings(),
          languageMeeting('asl', 'Sign Language Group', ['O', 'ASL']),
        ],
      });
      await expectMeetings(page, ['English Women Group', ...spanishNames]);
      const button = trigger(page, 'type');
      const label = button.locator('.tsml-dropdown__combined-label');
      await expect(label).toContainText('Women');
      await expect(label).toContainText('American Sign Language');
      await expect(label).toContainText('Spanish');
      const geometry = await label.evaluate(node => {
        const style = getComputedStyle(node);
        const rect = node.getBoundingClientRect();
        const parent = node.parentElement!.getBoundingClientRect();
        return {
          overflow: style.overflow,
          textOverflow: style.textOverflow,
          whiteSpace: style.whiteSpace,
          insideButton:
            rect.left >= parent.left - 1 && rect.right <= parent.right + 1,
        };
      });
      expect(geometry).toEqual({
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        insideButton: true,
      });
      const bounds = await button.boundingBox();
      expect(bounds).not.toBeNull();
      expect(bounds!.x).toBeGreaterThanOrEqual(-1);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width + 1);
    });
  }

  test('has no detectable WCAG A/AA violations with the language submenu open', async ({
    page,
  }) => {
    await openFinder(page);
    await expectMeetings(page, allNames);
    await openDropdown(page, 'language');
    await expect(menu(page, 'language')).toBeVisible();
    const { violations } = await new AxeBuilder({ page })
      .withTags([
        'wcag2a',
        'wcag2aa',
        'wcag21a',
        'wcag21aa',
        'wcag22a',
        'wcag22aa',
      ])
      .analyze();
    expect(violations).toEqual([]);
  });
});
