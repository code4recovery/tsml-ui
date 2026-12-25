import {
  cleanup,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import Controls from '../../../src/components/Controls';
import { defaults, SettingsProvider } from '../../../src/hooks';

const mocks = vi.hoisted(() => ({
  useData: vi.fn(),
  useInput: vi.fn(),
  useLocation: vi.fn(),
  useLocationAutocomplete: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock('../../../src/hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('../../../src/hooks')>()),
  useData: mocks.useData,
  useInput: mocks.useInput,
  useLocation: mocks.useLocation,
  useLocationAutocomplete: mocks.useLocationAutocomplete,
}));

vi.mock('react-router-dom', async importOriginal => ({
  ...(await importOriginal<typeof import('react-router-dom')>()),
  useNavigate: () => mocks.navigate,
}));

vi.mock('../../../src/components/Dropdown', () => ({
  default: () => null,
}));

const suggestions = [
  {
    name: 'Sydney',
    address: 'New South Wales, Australia',
    label: 'Sydney, New South Wales, Australia',
  },
  {
    name: 'Melbourne',
    address: 'Victoria, Australia',
    label: 'Melbourne, Victoria, Australia',
  },
];

describe('<Controls />', () => {
  beforeEach(() => {
    vi.clearAllMocks();

    HTMLElement.prototype.scrollIntoView = vi.fn();

    mocks.useData.mockReturnValue({
      capabilities: {
        coordinates: true,
        geolocation: true,
      },
      meetings: {
        'test-meeting': {
          distance: 5,
        },
      },
      slugs: ['test-meeting'],
    });

    mocks.useInput.mockReturnValue({
      input: {
        ...defaults.defaults,
        mode: 'location',
      },
    });

    mocks.useLocation.mockReturnValue({
      bounds: { east: '', north: '', south: '', west: '' },
    });

    mocks.useLocationAutocomplete.mockReturnValue({
      suggestions,
      loading: false,
    });
  });

  afterEach(() => {
    cleanup();
  });

  const renderControls = (
    userSettings: Partial<TSMLReactConfig> = {}
  ) =>
    render(
      <MemoryRouter>
        <SettingsProvider
          userSettings={{
            language: 'en',
            locationiq_api_key: 'test-api-key',
            ...userSettings,
          } as TSMLReactConfig}
        >
          <Controls />
        </SettingsProvider>
      </MemoryRouter>
    );

  const openSuggestions = () => {
    const input = screen.getByRole('combobox');

    fireEvent.change(input, {
      target: { value: 'Syd' },
    });

    return input;
  };

  it('is empty with no meetings', () => {
    mocks.useData.mockReturnValue({
      capabilities: {},
      meetings: {},
      slugs: [],
    });

    const { container } = renderControls();

    expect(container.firstChild).toBeNull();
  });

  it('disables autocomplete without an API key', () => {
    renderControls({
      locationiq_api_key: '',
    });

    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByRole('searchbox')).toBeTruthy();
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('disables autocomplete in standard search mode', () => {
    mocks.useInput.mockReturnValue({
      input: {
        ...defaults.defaults,
        mode: 'search',
      },
    });

    renderControls();

    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.getByRole('searchbox')).toBeTruthy();
  });

  it('enables autocomplete in location mode', () => {
    renderControls();

    const input = screen.getByRole('combobox');

    expect(input.getAttribute('aria-autocomplete')).toBe('list');
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('displays suggestions when typing a location', () => {
    renderControls();

    const input = openSuggestions();

    expect(input.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('listbox')).toBeTruthy();
    expect(screen.getAllByRole('option')).toHaveLength(2);

    expect(mocks.useLocationAutocomplete).toHaveBeenLastCalledWith(
      'Syd',
      'test-api-key',
      true,
      '',
      ''
    );
  });

  it('passes configured country restrictions to autocomplete', () => {
    renderControls({
      locationiq_countrycodes: ['AU', 'NZ'],
    });

    openSuggestions();

    expect(mocks.useLocationAutocomplete).toHaveBeenLastCalledWith(
      'Syd',
      'test-api-key',
      true,
      'au,nz',
      ''
    );
  });

  it('limits autocomplete to the area around the meetings', () => {
    mocks.useLocation.mockReturnValue({
      bounds: { east: '152', north: '-33', south: '-34', west: '150' },
    });

    renderControls();

    openSuggestions();

    expect(mocks.useLocationAutocomplete).toHaveBeenLastCalledWith(
      'Syd',
      'test-api-key',
      true,
      '',
      '149.75000,-34.25000,152.25000,-32.75000'
    );
  });

  it('selects a suggestion when clicked', () => {
    renderControls();

    const input = openSuggestions();

    fireEvent.click(screen.getAllByRole('option')[0]);

    expect((input as HTMLInputElement).value).toBe(
      suggestions[0].label
    );
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(mocks.navigate).toHaveBeenCalled();
  });

  it('navigates suggestions using ArrowDown and wraps around', () => {
    renderControls();

    const input = openSuggestions();
    const options = screen.getAllByRole('option');

    fireEvent.keyDown(input, { key: 'ArrowDown' });

    expect(options[0].getAttribute('aria-selected')).toBe('true');
    expect(input.getAttribute('aria-activedescendant')).toBe(
      options[0].id
    );

    fireEvent.keyDown(input, { key: 'ArrowDown' });

    expect(options[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(input, { key: 'ArrowDown' });

    expect(options[0].getAttribute('aria-selected')).toBe('true');
  });

  it('navigates suggestions using ArrowUp and wraps around', () => {
    renderControls();

    const input = openSuggestions();
    const options = screen.getAllByRole('option');

    fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(options[1].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(options[0].getAttribute('aria-selected')).toBe('true');

    fireEvent.keyDown(input, { key: 'ArrowUp' });

    expect(options[1].getAttribute('aria-selected')).toBe('true');
  });

  it('selects the highlighted suggestion using Enter', () => {
    renderControls();

    const input = openSuggestions();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect((input as HTMLInputElement).value).toBe(
      suggestions[0].label
    );
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(mocks.navigate).toHaveBeenCalled();
  });

  it('dismisses suggestions using Escape', () => {
    renderControls();

    const input = openSuggestions();

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Escape' });

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');
    expect(input.getAttribute('aria-activedescendant')).toBeNull();
    expect(mocks.navigate).not.toHaveBeenCalled();
  });

  it('dismisses suggestions when the input loses focus', () => {
    renderControls();

    const input = openSuggestions();

    fireEvent.blur(input);

    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('dismisses suggestions when clicking outside', () => {
    renderControls();

    openSuggestions();

    fireEvent.click(document.body);

    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('resets the highlighted suggestion when the search changes', () => {
    renderControls();

    const input = openSuggestions();

    fireEvent.keyDown(input, { key: 'ArrowDown' });

    expect(input.getAttribute('aria-activedescendant')).not.toBeNull();

    fireEvent.change(input, {
      target: { value: 'Mel' },
    });

    expect(input.getAttribute('aria-activedescendant')).toBeNull();
  });

  it('supports manually submitting a location search', () => {
    renderControls();

    const input = openSuggestions();
    const form = input.closest('form');

    expect(form).not.toBeNull();

    fireEvent.submit(form!);

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(mocks.navigate).toHaveBeenCalled();
  });

  it('does not display an empty suggestions list', () => {
    mocks.useLocationAutocomplete.mockReturnValue({
      suggestions: [],
      loading: false,
    });

    renderControls();

    const input = openSuggestions();

    expect(screen.queryByRole('listbox')).toBeNull();
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });
});