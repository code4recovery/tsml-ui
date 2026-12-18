import { cleanup, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  DataProvider,
  ErrorProvider,
  FilterProvider,
  InputProvider,
  LocationProvider,
  SettingsProvider,
  useData,
  useFilter,
} from '../../../src/hooks';
import type { JSONData } from '../../../src/types';
import {
  languageMeeting,
  multilingualMeetings,
} from '../../fixtures/meeting-languages';

function FilterResults() {
  const { waitingForData } = useData();
  const { filteredSlugs, waitingForFilter } = useFilter();
  return (
    <output data-testid="filter-results">
      {waitingForData || waitingForFilter
        ? 'loading'
        : JSON.stringify([...filteredSlugs].sort())}
    </output>
  );
}

async function expectResults(
  query: string,
  expected: string[],
  meetings = multilingualMeetings(),
  config: Partial<TSMLReactConfig> = {}
) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({
      ok: true,
      json: async () => structuredClone(meetings),
    }))
  );

  const { getByTestId } = render(
    <MemoryRouter initialEntries={[`/${query ? `?${query}` : ''}`]}>
      <ErrorProvider>
        <SettingsProvider
          userSettings={{ language: 'en', ...config } as TSMLReactConfig}
        >
          <InputProvider>
            <LocationProvider>
              <DataProvider src="https://test.com/meetings.json" timezone="UTC">
                <FilterProvider>
                  <FilterResults />
                </FilterProvider>
              </DataProvider>
            </LocationProvider>
          </InputProvider>
        </SettingsProvider>
      </ErrorProvider>
    </MemoryRouter>
  );

  await waitFor(() => {
    expect(getByTestId('filter-results').textContent).toBe(
      JSON.stringify([...expected].sort())
    );
  });
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('language filtering with the real providers', () => {
  it.each([
    {
      query: '',
      expected: [
        'english-open',
        'english-women',
        'spanish-women',
        'bilingual-women',
        'french-discussion',
        'unspecified',
      ],
    },
    {
      query: 'language=EN',
      expected: ['english-open', 'english-women', 'bilingual-women'],
    },
    { query: 'language=S', expected: ['spanish-women', 'bilingual-women'] },
    {
      query: 'language=EN/S',
      expected: [
        'english-open',
        'english-women',
        'spanish-women',
        'bilingual-women',
      ],
    },
    {
      query: 'language=S/EN',
      expected: [
        'english-open',
        'english-women',
        'spanish-women',
        'bilingual-women',
      ],
    },
    {
      query: 'language=EN/EN/S',
      expected: [
        'english-open',
        'english-women',
        'spanish-women',
        'bilingual-women',
      ],
    },
    {
      query: 'type=women&language=S',
      expected: ['spanish-women', 'bilingual-women'],
    },
    {
      query: 'type=women&language=EN/S',
      expected: ['english-women', 'spanish-women', 'bilingual-women'],
    },
    { query: 'type=women/open&language=EN', expected: [] },
    { query: 'region=south&language=EN', expected: ['bilingual-women'] },
    { query: 'weekday=tuesday&language=S', expected: ['spanish-women'] },
    { query: 'search=bilingual&language=EN/S', expected: ['bilingual-women'] },
    { query: 'type=spanish', expected: ['spanish-women', 'bilingual-women'] },
    { query: 'type=english/spanish', expected: ['bilingual-women'] },
    { query: 'type=spanish&language=EN', expected: ['bilingual-women'] },
    { query: 'type=spanish&language=FR', expected: [] },
    { query: 'language=DE', expected: [] },
    { query: 'language=ZZ', expected: [] },
  ])(
    'returns the unique expected slugs for "$query"',
    async ({ query, expected }) => {
      await expectResults(query, expected);
    }
  );

  it('honours an explicit language even when the data capability is false', async () => {
    await expectResults(
      'language=FR',
      [],
      [languageMeeting('a', 'English Group', ['EN'])]
    );
  });

  it('does not interpret untagged meetings as English', async () => {
    await expectResults(
      'language=EN',
      [],
      [languageMeeting('a', 'Untagged Group', [])]
    );
  });

  it('ignores a disabled language filter while retaining legacy type filtering', async () => {
    await expectResults(
      'type=spanish&language=FR',
      ['spanish-women', 'bilingual-women'],
      multilingualMeetings(),
      {
        filters: ['region', 'weekday', 'time', 'type'],
      }
    );
  });

  it('honours a configured language default', async () => {
    await expectResults(
      '',
      ['english-open', 'english-women', 'bilingual-women'],
      multilingualMeetings(),
      {
        defaults: { language: ['EN'] } as TSMLReactConfig['defaults'],
      }
    );
  });

  it('allows an explicit empty parameter to override a configured default', async () => {
    await expectResults(
      'language=',
      [
        'english-open',
        'english-women',
        'spanish-women',
        'bilingual-women',
        'french-discussion',
        'unspecified',
      ],
      multilingualMeetings(),
      {
        defaults: { language: ['EN'] } as TSMLReactConfig['defaults'],
      }
    );
  });
});
