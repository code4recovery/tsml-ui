import { getTypesForLanguage } from '@code4recovery/spec';
import { describe, expect, it } from 'vitest';

import {
  getTypeGroup,
  getTypeMatches,
  resolveTypeGroups,
} from '../../../src/helpers';

describe('resolveTypeGroups', () => {
  it.each([undefined, null, '', 'unknown', [], {}, { format: 'D' }])(
    'is off for %j',
    setting => {
      expect(resolveTypeGroups(setting as never)).toBeUndefined();
    }
  );

  it('assigns every A.A. type except open, closed, and temporarily closed', () => {
    const groups = resolveTypeGroups('aa');
    const ungrouped = Object.keys(getTypesForLanguage('en')).filter(
      type => getTypeGroup(type, groups) === 'other'
    );
    expect(ungrouped.sort()).toEqual(['C', 'O', 'TC']);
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
  const type = (key: string, group: string | undefined, slugs: string[]) => ({
    group,
    key,
    name: key,
    slugs,
  });
  const options = [
    type('big-book', 'format', ['a', 'c']),
    type('custom', 'My Group', ['a']),
    type('custom-2', 'My Group', ['d']),
    type('english', 'languages', ['a', 'b']),
    type('in-person', 'attendance', ['a', 'b']),
    type('online', 'attendance', ['b', 'c']),
    type('smoking', 'features', ['a']),
    type('spanish', 'languages', ['c']),
    type('step-study', 'format', ['b']),
    type('tc', 'other', ['b']),
    type('ungrouped-1', undefined, ['a']),
    type('ungrouped-2', undefined, ['b']),
    type('wheelchair', 'features', ['a', 'b']),
    type('xyz', 'other', ['a']),
  ];

  it('matches any type within a group, and all across groups', () => {
    expect(
      getTypeMatches(options, ['big-book', 'english', 'spanish', 'step-study'])
    ).toEqual([
      ['a', 'c', 'b'],
      ['a', 'b', 'c'],
    ]);
  });

  it('matches any type within a custom group', () => {
    expect(getTypeMatches(options, ['custom', 'custom-2'])).toEqual([
      ['a', 'd'],
    ]);
  });

  it.each([
    ['in-person', 'online'],
    ['smoking', 'wheelchair'],
    ['tc', 'xyz'],
    ['ungrouped-1', 'ungrouped-2'],
  ])('requires both %s and %s', (...selected) => {
    expect(getTypeMatches(options, selected)).toHaveLength(2);
  });

  it('matches nothing for an unknown type', () => {
    expect(getTypeMatches(options, ['nonexistent'])).toEqual([[]]);
  });
});
