import { getTypesForLanguage } from '@code4recovery/spec';
import { describe, expect, it } from 'vitest';

import {
  getTypeGroup,
  getTypeMatchGroups,
  getTypeMatches,
  resolveTypeGroups,
} from '../../../src/helpers';
import type { Index } from '../../../src/types';

describe('resolveTypeGroups', () => {
  it.each([undefined, null, '', 'unknown', [], {}, { format: 'D' }])(
    'is off for %j',
    setting => {
      expect(resolveTypeGroups(setting as never)).toBeUndefined();
    }
  );

  it('assigns every A.A. type except temporarily closed', () => {
    const groups = resolveTypeGroups('aa');
    const ungrouped = Object.keys(getTypesForLanguage('en')).filter(
      type => getTypeGroup(type, groups) === 'other'
    );
    expect(ungrouped).toEqual(['TC']);
  });

  it('only uses custom groups when they are defined', () => {
    const groups = resolveTypeGroups({ 'My Group': ['Y'] });
    expect(groups).toEqual({ 'My Group': ['Y'] });
    expect(getTypeGroup('Y', groups)).toBe('My Group');
    expect(getTypeGroup('W', groups)).toBe('other');
  });

  it('extends the A.A. groups', () => {
    const groups = resolveTypeGroups({
      extends: 'aa',
      format: ['BEACH'],
      languages: ['ASL'],
    });
    expect(getTypeGroup('BEACH', groups)).toBe('format');
    expect(getTypeGroup('D', groups)).toBe('format');
    expect(getTypeGroup('ASL', groups)).toBe('languages');
    expect(groups?.features).not.toContain('ASL');

    // the defaults aren't modified
    expect(getTypeGroup('ASL', resolveTypeGroups('aa'))).toBe('features');
  });
});

describe('getTypeGroup', () => {
  it('only groups attendance when groups are off', () => {
    expect(getTypeGroup('online')).toBe('attendance');
    expect(getTypeGroup('W')).toBeUndefined();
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

  it('returns the same OR clauses and AND terms for display and matching', () => {
    expect(
      getTypeMatchGroups(options, [
        'women',
        'online',
        'young-people',
        'wheelchair',
        'babysitting',
        'custom',
        'unknown',
        'discussion',
      ])
    ).toEqual([
      ['online'],
      ['wheelchair'],
      ['babysitting'],
      ['custom'],
      ['unknown'],
      ['women', 'young-people'],
      ['discussion'],
    ]);
  });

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
    [
      ['wheelchair', 'babysitting'],
      [['a', 'b'], ['b']],
    ],
  ])('requires all of %j', (selected, expected) => {
    expect(getTypeMatches(options, selected)).toEqual(expected);
  });

  it('requires all types when groups are off', () => {
    const ungrouped = options.map(option => ({ ...option, group: undefined }));
    expect(getTypeMatches(ungrouped, ['women', 'young-people'])).toEqual([
      ['a', 'b'],
      ['b', 'c'],
    ]);
  });

  it('matches any type in a custom group', () => {
    const custom = options.map(option => ({ ...option, group: 'My Group' }));
    expect(getTypeMatches(custom, ['women', 'discussion'])).toEqual([
      ['a', 'b', 'c'],
    ]);
  });

  it('matches nothing for an unknown type', () => {
    expect(getTypeMatches(options, ['nonexistent'])).toEqual([[]]);
  });
});
