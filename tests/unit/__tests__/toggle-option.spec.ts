import { describe, expect, it } from 'vitest';

import { toggleOption } from '../../../src/helpers';
import type { Index } from '../../../src/types';

const option = (key: string, children?: Index[], slugs = ['a']): Index => ({
  children,
  key,
  name: key,
  slugs,
});

const options = [
  option('county', [
    option('city', [
      option('downtown'),
      option('empty', [], []),
      option('uptown'),
    ]),
    option('town'),
  ]),
  option('elsewhere'),
];

describe('toggleOption', () => {
  it.each([
    ['selects in display order', ['elsewhere'], 'town', ['town', 'elsewhere']],
    ['unselects', ['town', 'elsewhere'], 'town', ['elsewhere']],
    [
      'replaces children with their parent',
      ['downtown', 'town'],
      'city',
      ['city', 'town'],
    ],
    ['unselects a parent and its children', ['city', 'downtown'], 'city', []],
    ['keeps siblings, without empty ones', ['city'], 'downtown', ['uptown']],
    [
      'keeps siblings at every level',
      ['county', 'elsewhere'],
      'downtown',
      ['uptown', 'town', 'elsewhere'],
    ],
    ['keeps the siblings of a parent', ['county'], 'city', ['town']],
    [
      'handles a parent and child both in the URL',
      ['county', 'city', 'downtown'],
      'downtown',
      ['uptown', 'town'],
    ],
    ['keeps unknown keys', ['unknown'], 'town', ['unknown', 'town']],
  ])('%s', (_name, selected, key, expected) => {
    expect(toggleOption(options, selected, key)).toEqual(expected);
  });

  it('replaces options that cannot be selected together', () => {
    const types = [option('closed'), option('men'), option('open')];
    expect(
      toggleOption(types, ['men', 'open'], 'closed', ['closed', 'open'])
    ).toEqual(['closed', 'men']);
  });
});
