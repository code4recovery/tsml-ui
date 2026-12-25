import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { PropsWithChildren } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { defaults } from '../../../src/hooks/settings';
import { FilterProvider, useFilter } from '../../../src/hooks/filter';

const origin = { latitude: 37.3, longitude: -121.8 };

const state = vi.hoisted(() => ({
  data: {
    capabilities: {},
    indexes: {},
    meetings: {
      exact: { latitude: 37.3, longitude: -121.8, name: 'Exact' },
      far: { latitude: 38.3, longitude: -120.8, name: 'Far' },
      'same-latitude': { latitude: 37.3, longitude: -121.81, name: 'Near' },
      unknown: { name: 'Unknown' },
    },
    slugs: ['exact', 'far', 'same-latitude', 'unknown'],
    waitingForData: false,
  },
  input: {} as object,
}));

vi.mock('../../../src/hooks/data', () => ({ useData: () => state.data }));
vi.mock('../../../src/hooks/input', () => ({
  useInput: () => ({ input: state.input }),
}));
vi.mock('../../../src/hooks/location', () => ({
  useLocation: () => ({ ...origin, waitingForLocation: false }),
}));

describe('distance filter', () => {
  afterEach(cleanup);

  it('includes meetings at or level with the searched location', async () => {
    state.input = { ...defaults.defaults, distance: 5, mode: 'location' };

    const { result } = renderHook(() => useFilter(), {
      wrapper: ({ children }: PropsWithChildren) => (
        <MemoryRouter>
          <FilterProvider>{children}</FilterProvider>
        </MemoryRouter>
      ),
    });

    await waitFor(() => expect(result.current.waitingForFilter).toBe(false));

    expect([...result.current.filteredSlugs].sort()).toEqual([
      'exact',
      'same-latitude',
    ]);
  });
});
