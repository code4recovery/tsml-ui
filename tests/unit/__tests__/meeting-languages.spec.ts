import { getTypesForLanguage, isMeetingType } from '@code4recovery/spec';
import { describe, expect, it } from 'vitest';

import { formatSlug } from '../../../src/helpers/format-slug';
import { getFilterLabel } from '../../../src/helpers/get-filter-label';
import { getVisibleTypeOptions } from '../../../src/helpers/get-visible-type-options';
import {
  isMeetingLanguageType,
  meetingLanguageTypes,
} from '../../../src/helpers/meeting-languages';
import { en, fr } from '../../../src/i18n';
import type { Index } from '../../../src/types';

// Explicit contract against spec 1.1.11; review when new types are adopted.
const expectedLanguageCodes =
  'AF AM AR ASL BG DA DE EL EN FA FI FR HE HI HR HU IS ITA JA KA KOR LT LV ML MT NE NL NO POL POR PUN RUS S SK SL SV TH TL TUR UK'.split(
    ' '
  );

describe('meeting language taxonomy', () => {
  it('recognises all 40 current specification language codes', () => {
    expect([...meetingLanguageTypes].sort()).toEqual(
      [...expectedLanguageCodes].sort()
    );
    expect(meetingLanguageTypes.every(isMeetingType)).toBe(true);
    expect(expectedLanguageCodes.every(isMeetingLanguageType)).toBe(true);
    expect(new Set(meetingLanguageTypes).size).toBe(
      meetingLanguageTypes.length
    );
  });

  it('does not mistake other specification types for languages', () => {
    const otherCodes = Object.keys(getTypesForLanguage('en')).filter(
      code => !expectedLanguageCodes.includes(code)
    );
    expect(otherCodes.length).toBeGreaterThan(0);
    expect(otherCodes.some(isMeetingLanguageType)).toBe(false);
  });

  it.each([
    'active',
    'inactive',
    'online',
    'in-person',
    'SPD',
    'ZZ',
    'en',
    'ES',
    '',
  ])('rejects non-canonical code %s', code =>
    expect(isMeetingLanguageType(code)).toBe(false)
  );
});

const options: Index[] = [
  { key: 'english', name: 'English', slugs: ['a'] },
  { key: 'spanish', name: 'Spanish', slugs: ['b'] },
  { key: 'women', name: 'Women', slugs: ['b'] },
  { key: 'online', name: 'Online', slugs: ['a', 'b'] },
];

describe('getVisibleTypeOptions', () => {
  it('hides language types but preserves non-language types and order', () => {
    expect(getVisibleTypeOptions(options, en.types, [], true)).toEqual([
      options[2],
      options[3],
    ]);
    expect(options).toHaveLength(4);
  });

  it('preserves selected legacy language types', () => {
    expect(getVisibleTypeOptions(options, en.types, ['spanish'], true)).toEqual(
      [options[1], options[2], options[3]]
    );
  });

  it('preserves all types when the dedicated filter is disabled or hidden', () => {
    expect(getVisibleTypeOptions(options, en.types, [], false)).toEqual(
      options
    );
  });

  it('uses localised labels rather than English slugs', () => {
    const frenchOptions: Index[] = [
      { key: formatSlug(fr.types.S), name: fr.types.S, slugs: ['a'] },
      { key: formatSlug(fr.types.W), name: fr.types.W, slugs: ['b'] },
    ];
    expect(getVisibleTypeOptions(frenchOptions, fr.types, [], true)).toEqual([
      frenchOptions[1],
    ]);
  });

  it('preserves a type whose customised slug collides with a language', () => {
    const labels = { ...en.types, W: 'English' };
    expect(getVisibleTypeOptions(options, labels, [], true)).toContainEqual(
      options[0]
    );
  });
});

describe('getFilterLabel', () => {
  it('prefers the label from the index', () => {
    expect(
      getFilterLabel(
        [{ key: 'EN', name: 'Custom English', slugs: ['a'] }],
        'language',
        'EN',
        en
      )
    ).toBe('Custom English');
  });

  it('uses the translated type label when the language is unavailable', () => {
    expect(getFilterLabel([], 'language', 'FR', en)).toBe(en.types.FR);
    expect(getFilterLabel([], 'language', 'FR', fr)).toBe(fr.types.FR);
  });

  it('falls back to the raw value for unknown codes', () => {
    expect(getFilterLabel([], 'language', 'ZZ', en)).toBe('ZZ');
  });

  it('continues resolving nested region options', () => {
    const regions: Index[] = [
      {
        key: 'north',
        name: 'North',
        slugs: ['a'],
        children: [{ key: 'city', name: 'City', slugs: ['a'] }],
      },
    ];
    expect(getFilterLabel(regions, 'region', 'city', en)).toBe('City');
  });
});
