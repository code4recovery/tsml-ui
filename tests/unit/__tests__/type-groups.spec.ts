import { getTypesForLanguage } from '@code4recovery/spec';
import { describe, expect, it } from 'vitest';

import { getTypeGroup, getTypeMatches } from '../../../src/helpers';
import type { Index } from '../../../src/types';

describe('getTypeGroup', () => {
  it('assigns every type in the spec except temporarily closed', () => {
    const ungrouped = Object.keys(getTypesForLanguage('en')).filter(
      type => getTypeGroup(type) === 'other'
    );
    expect(ungrouped).toEqual(['TC']);
  });

  it('puts custom types in other', () => {
    expect(getTypeGroup('CUSTOM')).toBe('other');
  });
});

describe('getTypeMatches', () => {
  const options: Index[] = [
    { group: 'attendance', key: 'in-person', name: '', slugs: ['a', 'b'] },
    { group: 'attendance', key: 'online', name: '', slugs: ['b', 'c'] },
    { group: 'communities', key: 'women', name: '', slugs: ['a', 'b'] },
    { group: 'communities', key: 'young-people', name: '', slugs: ['b', 'c'] },
    { group: 'features', key: 'wheelchair', name: '', slugs: ['a', 'b'] },
    { group: 'features', key: 'babysitting', name: '', slugs: ['b'] },
    { group: 'format', key: 'discussion', name: '', slugs: ['c'] },
    { group: 'other', key: 'custom', name: '', slugs: ['a'] },
  ];

  it('matches any type within a group, without duplicates', () => {
    expect(getTypeMatches(options, ['women', 'young-people'])).toEqual([
      ['a', 'b', 'c'],
    ]);
  });

  it('keeps groups separate so they are intersected', () => {
    expect(getTypeMatches(options, ['women', 'discussion'])).toEqual([
      ['a', 'b'],
      ['c'],
    ]);
  });

  it.each([
    [
      ['in-person', 'online'],
      [
        ['a', 'b'],
        ['b', 'c'],
      ],
    ],
    [['wheelchair', 'babysitting'], [['a', 'b'], ['b']]],
  ])('requires all of %j', (selected, expected) => {
    expect(getTypeMatches(options, selected)).toEqual(expected);
  });

  it('matches nothing for an unknown type', () => {
    expect(getTypeMatches(options, ['nonexistent'])).toEqual([[]]);
  });
});
