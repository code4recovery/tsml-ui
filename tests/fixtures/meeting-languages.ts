import type { JSONData } from '../../src/types';

export function languageMeeting(
  slug: string,
  name: string,
  types: string[],
  overrides: Partial<JSONData> = {}
): JSONData {
  return {
    slug,
    name,
    types: [...types],
    day: 1,
    time: '09:00',
    timezone: 'UTC',
    formatted_address: '123 Main St, Anytown, OK, USA',
    latitude: 35.5,
    longitude: -97.5,
    regions: ['North'],
    ...overrides,
  };
}

export function multilingualMeetings(): JSONData[] {
  return [
    languageMeeting('english-open', 'English Open Group', ['O', 'EN']),
    languageMeeting('english-women', 'English Women Group', ['W', 'EN']),
    languageMeeting('spanish-women', 'Spanish Women Group', ['W', 'S'], {
      day: 2,
      time: '19:00',
      regions: ['South'],
    }),
    languageMeeting(
      'bilingual-women',
      'Bilingual Women Group',
      ['W', 'EN', 'S'],
      {
        day: 3,
        time: '19:00',
        regions: ['South'],
      }
    ),
    languageMeeting(
      'french-discussion',
      'French Discussion Group',
      ['D', 'FR'],
      {
        day: 4,
        time: '12:00',
      }
    ),
    languageMeeting('unspecified', 'Unspecified Language Group', ['O']),
  ];
}

export function inactiveLanguageMeeting(
  slug: string,
  types: string[]
): JSONData {
  return languageMeeting(slug, slug, types, {
    formatted_address: 'Anytown, OK, USA',
    latitude: undefined,
    longitude: undefined,
    approximate: true,
  });
}
