import { describe, expect, it } from 'vitest';

import { formatSlug } from '../../../src/helpers/format-slug';
import { loadMeetingData } from '../../../src/helpers/load-meeting-data';
import { defaults, type Data } from '../../../src/hooks';
import type { JSONData } from '../../../src/types';
import {
  inactiveLanguageMeeting,
  languageMeeting,
  multilingualMeetings,
} from '../../fixtures/meeting-languages';

function load(
  data: JSONData[],
  locale: Lang = 'en',
  filters = defaults.filters
) {
  // loadMeetingData mutates capabilities; construct a fresh object each time.
  const capabilities: Data['capabilities'] = {
    coordinates: false,
    distance: false,
    geolocation: false,
    inactive: false,
    language: false,
    location: false,
    region: false,
    sharing: false,
    time: false,
    type: false,
    weekday: false,
  };
  const settings = { ...defaults, language: locale, filters };
  return loadMeetingData(
    structuredClone(data),
    capabilities,
    settings,
    settings.strings[locale],
    'UTC'
  );
}

const active = (slug: string, types: string[]) =>
  languageMeeting(slug, slug, types);

describe('meeting language index', () => {
  it('builds sorted, translated options with unique matching slugs', () => {
    const { indexes, capabilities } = load(multilingualMeetings());
    expect(indexes.language).toEqual([
      {
        key: 'EN',
        name: 'English',
        slugs: ['english-open', 'english-women', 'bilingual-women'],
      },
      { key: 'FR', name: 'French', slugs: ['french-discussion'] },
      {
        key: 'S',
        name: 'Spanish',
        slugs: ['spanish-women', 'bilingual-women'],
      },
    ]);
    expect(capabilities.language).toBe(true);
  });

  it('deduplicates repeated codes without losing bilingual matches', () => {
    const { indexes } = load([
      active('a', ['EN', 'EN', 'S', 'S']),
      active('b', ['EN']),
    ]);
    expect(indexes.language).toEqual([
      { key: 'EN', name: 'English', slugs: ['a', 'b'] },
      { key: 'S', name: 'Spanish', slugs: ['a'] },
    ]);
  });

  it('retains language codes on meetings and legacy language entries in the type index', () => {
    const { indexes, meetings } = load(multilingualMeetings());
    expect(meetings['bilingual-women'].types).toEqual(
      expect.arrayContaining(['W', 'EN', 'S'])
    );
    expect(
      indexes.type.find(option => option.key === 'spanish')?.slugs
    ).toEqual(['spanish-women', 'bilingual-women']);
    expect(
      indexes.type.find(option => option.key === 'english')?.slugs
    ).toEqual(['english-open', 'english-women', 'bilingual-women']);
  });

  it('recognises sign language and ignores unknown codes', () => {
    const { indexes } = load([
      active('a', ['ASL', 'ZZ', 'O']),
      active('b', ['EN']),
    ]);
    expect(indexes.language.map(option => option.key).sort()).toEqual([
      'ASL',
      'EN',
    ]);
  });

  it('does not infer a language for an untagged meeting', () => {
    const { indexes, meetings } = load([active('a', []), active('b', ['EN'])]);
    expect(indexes.language).toEqual([
      { key: 'EN', name: 'English', slugs: ['b'] },
    ]);
    expect(meetings.a.types).not.toContain('EN');
  });

  it('keeps stable keys across UI languages and translates labels', () => {
    const english = load(multilingualMeetings(), 'en').indexes.language;
    const french = load(multilingualMeetings(), 'fr').indexes.language;
    expect(french.map(option => option.key).sort()).toEqual(
      english.map(option => option.key).sort()
    );
    for (const option of french) {
      expect(option.name).toBe(defaults.strings.fr.types[option.key]);
      expect(option.slugs).toEqual(
        english.find(item => item.key === option.key)?.slugs
      );
    }
    expect(french.map(option => option.name)).toEqual(
      french.map(option => option.name).sort((a, b) => a.localeCompare(b, 'fr'))
    );
    expect(
      load(multilingualMeetings(), 'fr').indexes.type.find(
        option => option.key === formatSlug(defaults.strings.fr.types.S)
      )
    ).toBeDefined();
  });

  it.each([
    { label: 'no language metadata', types: [[], []], expected: false },
    { label: 'uniform English', types: [['EN'], ['EN']], expected: false },
    {
      label: 'uniform bilingual',
      types: [
        ['EN', 'S'],
        ['EN', 'S'],
      ],
      expected: false,
    },
    { label: 'English and Spanish', types: [['EN'], ['S']], expected: true },
    { label: 'Spanish and unspecified', types: [['S'], []], expected: true },
    {
      label: 'English and bilingual',
      types: [['EN'], ['EN', 'S']],
      expected: true,
    },
  ])('detects whether filtering is useful: $label', ({ types, expected }) => {
    const { capabilities } = load(
      types.map((codes, i) => active(`meeting-${i}`, codes))
    );
    expect(capabilities.language).toBe(expected);
  });

  it('does not expose languages found only on inactive meetings', () => {
    const { indexes, meetings } = load([
      active('a', ['EN']),
      inactiveLanguageMeeting('b', ['FR']),
    ]);
    expect(meetings.b.isActive).toBe(false);
    expect(indexes.language.map(option => option.key)).toEqual(['EN']);
    expect(meetings.b.types).toContain('FR');
  });

  it('retains inactive slugs for languages also used by active meetings', () => {
    const { indexes } = load([
      active('a', ['EN']),
      inactiveLanguageMeeting('b', ['EN']),
      active('c', ['S']),
    ]);
    expect(indexes.language.find(option => option.key === 'EN')?.slugs).toEqual(
      ['a', 'b']
    );
  });

  it('preserves the legacy index even when language filtering is disabled', () => {
    const { indexes } = load(
      multilingualMeetings(),
      'en',
      defaults.filters.filter(filter => filter !== 'language')
    );
    expect(
      indexes.type.find(option => option.key === 'spanish')?.slugs
    ).toEqual(['spanish-women', 'bilingual-women']);
  });
});
