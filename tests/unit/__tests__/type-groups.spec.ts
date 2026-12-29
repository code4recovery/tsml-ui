import { getTypesForLanguage } from '@code4recovery/spec';
import { describe, expect, it } from 'vitest';

import { getTypeGroup, resolveTypeGroups } from '../../../src/helpers';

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
