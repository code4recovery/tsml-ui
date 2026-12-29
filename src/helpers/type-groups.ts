import type { Index } from '../types';
import { getIndexByKey } from './get-index-by-key';

type TypeGroups = Record<string, string[]>;

// added by TSML UI, so they're always grouped, at the top of the dropdown
const attendanceTypes = ['active', 'inactive', 'in-person', 'online'];

// A.A. groups follow the Meeting Guide app, plus the languages it omits. these
// are opt-in because other programs use the same codes for different types
const aaTypeGroups: TypeGroups = {
  // the order here is the order they're displayed in
  access: ['O', 'C'],
  format: [
    '11',
    '12x12',
    'ABSI',
    'B',
    'BE',
    'D',
    'DR',
    'FF',
    'GR',
    'H',
    'LIT',
    'LS',
    'MED',
    'OUT',
    'SP',
    'SPD',
    'ST',
    'TR',
  ],
  communities: [
    'A',
    'BI',
    'DD',
    'G',
    'L',
    'LGBTQ',
    'M',
    'N',
    'NB',
    'NDG',
    'P',
    'POC',
    'SEN',
    'T',
    'W',
    'Y',
  ],
  languages: [
    'AF',
    'AM',
    'AR',
    'BG',
    'DA',
    'DE',
    'EL',
    'EN',
    'FA',
    'FI',
    'FR',
    'HE',
    'HI',
    'HR',
    'HU',
    'IS',
    'ITA',
    'JA',
    'KA',
    'KOR',
    'LT',
    'LV',
    'ML',
    'MT',
    'NE',
    'NL',
    'NO',
    'POL',
    'POR',
    'PUN',
    'RUS',
    'S',
    'SK',
    'SL',
    'SV',
    'TH',
    'TL',
    'TUR',
    'UK',
  ],
  features: [
    'AL',
    'AL-AN',
    'ASL',
    'BA',
    'BRK',
    'CAN',
    'CF',
    'DB',
    'POA',
    'SM',
    'X',
    'XB',
    'XT',
  ],
};

// get groups from the type_groups setting, or undefined if it's not in use
export function resolveTypeGroups(
  setting: TSMLReactConfig['type_groups']
): TypeGroups | undefined {
  if (setting === 'aa') return aaTypeGroups;
  if (!setting || typeof setting !== 'object') return undefined;

  const { extends: preset, ...custom } = setting;
  const groups: TypeGroups = {};

  // a type can only be in one group, so custom groups take precedence
  const customTypes = Object.values(custom).flat();
  if (preset === 'aa') {
    Object.entries(aaTypeGroups).forEach(([group, types]) => {
      groups[group] = types.filter(type => !customTypes.includes(type));
    });
  }
  Object.entries(custom).forEach(([group, types]) => {
    if (!Array.isArray(types)) return;
    groups[group] = [...(groups[group] ?? []), ...types];
  });

  return Object.keys(groups).length ? groups : undefined;
}

// when groups are in use, anything that isn't in one goes in "other"
export function getTypeGroup(
  type: string,
  groups?: TypeGroups
): string | undefined {
  if (attendanceTypes.includes(type)) return 'attendance';
  if (!groups) return undefined;
  return (
    Object.keys(groups).find(group => groups[group].includes(type)) ?? 'other'
  );
}

// groups where a meeting has to match all of the selected types (eg in-person +
// online). in the rest, it can match any. ungrouped types always have to match
const matchAllGroups = ['attendance', 'features', 'other'];

// group selected keys with OR within each group and AND between groups.
// use the same groups for filtering and for displaying the active filters.
export function getTypeMatchGroups(options: Index[], selected: string[]) {
  const matchAny = new Map<string, string[]>();
  const matches: string[][] = [];

  selected.forEach(key => {
    const option = getIndexByKey(options, key);
    if (option?.group && !matchAllGroups.includes(option.group)) {
      const group = matchAny.get(option.group) ?? [];
      group.push(key);
      matchAny.set(option.group, group);
    } else {
      matches.push([key]);
    }
  });

  return [...matches, ...matchAny.values()];
}

// get lists of slugs for the selected types, to be intersected with each other
export function getTypeMatches(options: Index[], selected: string[]) {
  return getTypeMatchGroups(options, selected).map(keys => [
    ...new Set(keys.flatMap(key => getIndexByKey(options, key)?.slugs ?? [])),
  ]);
}
