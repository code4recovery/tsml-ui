import type { Index, TypeGroup } from '../types';
import { getIndexByKey } from './get-index-by-key';

// groups that are always visible at the top of the types dropdown
export const topTypeGroups: TypeGroup[] = ['attendance', 'access'];

// groups that are shown as expandable sections, in display order
export const expandableTypeGroups = [
  'format',
  'communities',
  'languages',
  'features',
  'other',
] as const;

// groupings follow the Meeting Guide app, plus the languages it omits
const typeGroups: Partial<Record<TypeGroup, string[]>> = {
  access: ['O', 'C'],
  attendance: ['active', 'inactive', 'in-person', 'online'],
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
};

const groupByType = new Map(
  Object.entries(typeGroups).flatMap(([group, types]) =>
    types.map(type => [type, group as TypeGroup] as const)
  )
);

// custom types (and any the spec adds later) fall into "other"
export const getTypeGroup = (type: string): TypeGroup =>
  groupByType.get(type) ?? 'other';

// groups where a meeting can match any one of the selected types. in the rest,
// a meeting has to match them all (eg in-person + online, or two features)
const matchAnyGroups: (TypeGroup | undefined)[] = [
  'access',
  'communities',
  'format',
  'languages',
];

// get lists of slugs for the selected types, to be intersected with each other
export function getTypeMatches(options: Index[], selected: string[]) {
  const matchAny = new Map<TypeGroup, Set<string>>();
  const matches: string[][] = [];

  selected.forEach(key => {
    const option = getIndexByKey(options, key);
    const slugs = option?.slugs ?? [];
    if (option?.group && matchAnyGroups.includes(option.group)) {
      const group = matchAny.get(option.group) ?? new Set();
      slugs.forEach(slug => group.add(slug));
      matchAny.set(option.group, group);
    } else {
      matches.push(slugs);
    }
  });

  return [...matches, ...[...matchAny.values()].map(slugs => [...slugs])];
}
