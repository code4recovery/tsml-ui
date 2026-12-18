import type { MeetingType } from '@code4recovery/spec';
/**
 * Meeting type codes representing languages in @code4recovery/spec.
 *
 * The specification does not currently expose a separate language
 * classification. Keep this list aligned with the specification when
 * adopting new meeting types.
 */
export const meetingLanguageTypes = [
  'AF',
  'AM',
  'AR',
  'ASL',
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
] as const satisfies readonly MeetingType[];

export type MeetingLanguageType = (typeof meetingLanguageTypes)[number];

const meetingLanguageTypeSet = new Set<string>(meetingLanguageTypes);

export function isMeetingLanguageType(
  type: string
): type is MeetingLanguageType {
  return meetingLanguageTypeSet.has(type);
}
