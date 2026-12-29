import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { Index } from '../../../src/components/TsmlUI';
import { defaults, SettingsProvider } from '../../../src/hooks';

// the same objects on every render, so effects that depend on them don't loop
const mocks = {
  data: {
    capabilities: { weekday: true },
    indexes: {
      weekday: [{ key: 'monday', name: 'Monday', slugs: ['a'] }],
    },
    meetings: {},
    slugs: ['a'],
    waitingForData: false,
  },
  error: {},
  filter: { filteredSlugs: [], inProgress: [] },
  input: { input: { ...defaults.defaults, weekday: ['monday'] } },
  location: { bounds: {}, waitingForLocation: false },
};

vi.mock('../../../src/hooks', async () => ({
  ...(await vi.importActual('../../../src/hooks')),
  useData: () => mocks.data,
  useError: () => mocks.error,
  useFilter: () => mocks.filter,
  useInput: () => mocks.input,
  useLocation: () => mocks.location,
}));

const renderIndex = (settings: object) =>
  render(
    <MemoryRouter>
      <SettingsProvider
        userSettings={{ language: 'en', ...settings } as TSMLReactConfig}
      >
        <Index />
      </SettingsProvider>
    </MemoryRouter>
  );

const heading = () => screen.queryByRole('heading', { level: 1 });
const search = () => screen.queryByRole('searchbox');

afterEach(() => {
  cleanup();
  document.title = '';
});

describe('show settings', () => {
  it.each([{}, { show: {} }, { show: { controls: true, title: true } }])(
    'shows the title and controls for %j',
    settings => {
      renderIndex(settings);
      expect(heading()).toHaveTextContent('Monday Meetings');
      expect(search()).toBeInTheDocument();
    }
  );

  it('hides the title, but still sets the window title', () => {
    renderIndex({ show: { title: false } });
    expect(heading()).toBeNull();
    expect(search()).toBeInTheDocument();
    expect(document.title).toBe('Monday Meetings');
  });

  it('hides the controls', () => {
    renderIndex({ show: { controls: false } });
    expect(heading()).toBeInTheDocument();
    expect(search()).toBeNull();
  });
});
