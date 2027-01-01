import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from '@testing-library/react';
import { MemoryRouter, useLocation as useRoute } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import Controls from '../../../src/components/Controls';
import { InputProvider, SettingsProvider } from '../../../src/hooks';

const mocks = vi.hoisted(() => ({ useData: vi.fn() }));

vi.mock('../../../src/hooks', async importOriginal => ({
  ...(await importOriginal<typeof import('../../../src/hooks')>()),
  useData: mocks.useData,
  useLocation: () => ({
    bounds: { east: '', north: '', south: '', west: '' },
    waitingForLocation: false,
  }),
}));

const Search = () => <output data-testid="url">{useRoute().search}</output>;

const renderControls = (
  search = '',
  userSettings: Partial<TSMLReactConfig> = {}
) =>
  render(
    <MemoryRouter initialEntries={[`/${search}`]}>
      <SettingsProvider
        userSettings={
          {
            language: 'en',
            type_groups: 'aa',
            ...userSettings,
          } as TSMLReactConfig
        }
      >
        <InputProvider>
          <Controls />
          <Search />
        </InputProvider>
      </SettingsProvider>
    </MemoryRouter>
  );

const url = () =>
  new URLSearchParams(screen.getByTestId('url').textContent ?? '');
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const checkbox = (name: RegExp) => screen.getByRole('checkbox', { name });
const typeMenu = () =>
  document.querySelector<HTMLElement>('button#type + .tsml-dropdown')!;

const mockIndexes = (indexes: object) => {
  const data = mocks.useData();
  mocks.useData.mockReturnValue({
    ...data,
    indexes: { ...data.indexes, ...indexes },
  });
};

beforeEach(() => {
  mocks.useData.mockReturnValue({
    capabilities: {
      coordinates: true,
      geolocation: true,
      region: true,
      type: true,
      weekday: true,
    },
    indexes: {
      distance: [],
      region: [
        {
          children: [
            { key: 'downtown', name: 'Downtown', slugs: ['a'] },
            { key: 'uptown', name: 'Uptown', slugs: ['b'] },
          ],
          key: 'city',
          name: 'City',
          slugs: ['a', 'b'],
        },
      ],
      time: [],
      type: [
        {
          group: 'attendance',
          key: 'online',
          name: 'Online',
          slugs: ['a', 'b'],
        },
        { group: 'communities', key: 'women', name: 'Women', slugs: ['a'] },
        {
          group: 'communities',
          key: 'young-people',
          name: 'Young People',
          slugs: ['b'],
        },
        { group: 'languages', key: 'spanish', name: 'Spanish', slugs: [] },
        { group: 'other', key: 'custom', name: 'Custom', slugs: ['a'] },
      ],
      weekday: [{ key: 'monday', name: 'Monday', slugs: ['a'] }],
    },
    meetings: { a: { distance: 1 }, b: { distance: 2 } },
    slugs: ['a', 'b'],
  });
});

afterEach(cleanup);

describe('type filters', () => {
  it('stays open while selecting several types', () => {
    renderControls();
    fireEvent.click(button('Any Type'));
    fireEvent.click(button('Communities'));
    fireEvent.click(checkbox(/Women/));
    fireEvent.click(checkbox(/Young People/));

    expect(typeMenu()).toBeVisible();
    expect(checkbox(/Women/)).toBeChecked();
    expect(checkbox(/Young People/)).toBeChecked();
    expect(url().get('type')).toBe('women/young-people');
    expect(button('Communities (2)')).toBeInTheDocument();

    fireEvent.click(checkbox(/Online/));
    expect(button('Types (3)')).toBeInTheDocument();
  });

  it('names one type on the button, and counts two or more', () => {
    renderControls('?type=women');
    fireEvent.click(button('Women'));
    fireEvent.click(checkbox(/Young People/));
    expect(button('Types (2)')).toBeInTheDocument();
  });

  it('unselects one type, then all of them', () => {
    renderControls('?type=online/women/young-people');
    fireEvent.click(button('Types (3)'));
    fireEvent.click(checkbox(/Women/));
    expect(url().get('type')).toBe('online/young-people');

    fireEvent.click(within(typeMenu()).getByText('Any Type'));
    expect(url().has('type')).toBe(false);
    expect(checkbox(/Online/)).not.toBeChecked();
  });

  it('expands groups that contain a selection, and toggles them', () => {
    renderControls('?type=women');
    fireEvent.click(button('Women'));

    const group = button('Communities (1)');
    expect(group).toHaveAttribute('aria-expanded', 'true');
    fireEvent.click(group);
    expect(group).toHaveAttribute('aria-expanded', 'false');
  });

  it('lists ungrouped types under other, and hides empty groups', () => {
    renderControls();
    fireEvent.click(button('Any Type'));
    fireEvent.click(button('Other'));
    expect(checkbox(/Custom/)).toBeInTheDocument();
    expect(screen.queryByText('Language')).toBeNull();
  });

  it('closes on escape and returns focus', () => {
    renderControls();
    const toggle = button('Any Type');
    fireEvent.click(toggle);
    fireEvent.keyDown(typeMenu(), { key: 'a' });
    expect(typeMenu()).toBeVisible();
    fireEvent.keyDown(typeMenu(), { key: 'Escape' });
    expect(typeMenu()).not.toBeVisible();
    expect(toggle).toHaveFocus();
  });
});

describe('type filters without groups', () => {
  it('lists every type, with attendance first', () => {
    const data = mocks.useData();
    mocks.useData.mockReturnValue({
      ...data,
      indexes: {
        ...data.indexes,
        type: [
          { key: 'women', name: 'Women', slugs: ['a'] },
          { group: 'attendance', key: 'online', name: 'Online', slugs: ['a'] },
          { key: 'custom', name: 'Custom', slugs: ['a'] },
        ],
      },
    });
    renderControls('', { type_groups: undefined });
    fireEvent.click(button('Any Type'));
    expect(
      within(typeMenu())
        .getAllByRole('checkbox')
        .map(box => box.nextElementSibling?.textContent)
    ).toEqual(['Online', 'Women', 'Custom']);
    expect(typeMenu().querySelector('[aria-expanded]')).toBeNull();
  });
});

describe('custom type groups', () => {
  it('uses the configured names and order', () => {
    const data = mocks.useData();
    mocks.useData.mockReturnValue({
      ...data,
      indexes: {
        ...data.indexes,
        type: [
          { group: 'Focus', key: 'women', name: 'Women', slugs: ['a'] },
          { group: 'format', key: 'step', name: 'Step', slugs: ['a'] },
          { group: 'other', key: 'custom', name: 'Custom', slugs: ['a'] },
        ],
      },
    });
    renderControls('', { type_groups: { format: ['ST'], Focus: ['W'] } });
    fireEvent.click(button('Any Type'));
    expect(
      [...typeMenu().querySelectorAll('[aria-expanded]')].map(
        toggle => toggle.textContent
      )
    ).toEqual(['Format', 'Focus', 'Other']);
  });
});

describe('other dropdowns', () => {
  it('selects several regions without closing the menu', () => {
    renderControls();
    fireEvent.click(button('Anywhere'));
    fireEvent.click(button('Expand'));
    expect(button('Collapse')).toBeInTheDocument();

    fireEvent.click(checkbox(/Downtown/));
    fireEvent.click(checkbox(/Uptown/));
    expect(url().get('region')).toBe('downtown/uptown');
    expect(button('Regions (2)')).toHaveAttribute('aria-expanded', 'true');
  });

  it('checks regions inside a checked region', () => {
    renderControls('?region=city');
    fireEvent.click(button('City'));
    fireEvent.click(button('Expand'));
    expect(checkbox(/Downtown/)).toBeChecked();
    expect(checkbox(/Uptown/)).toBeChecked();

    // unchecking one keeps the other
    fireEvent.click(checkbox(/Downtown/));
    expect(checkbox(/City/)).not.toBeChecked();
    expect(checkbox(/Downtown/)).not.toBeChecked();
    expect(checkbox(/Uptown/)).toBeChecked();
    expect(url().get('region')).toBe('uptown');

    fireEvent.click(checkbox(/City/));
    expect(checkbox(/Downtown/)).toBeChecked();
    expect(url().get('region')).toBe('city');

    fireEvent.click(checkbox(/City/));
    expect(checkbox(/Uptown/)).not.toBeChecked();
    expect(url().has('region')).toBe(false);
  });

  it('expands regions that contain a selection', () => {
    renderControls('?region=downtown');
    fireEvent.click(button('Downtown'));
    expect(button('Collapse')).toBeInTheDocument();
    expect(checkbox(/Downtown/)).toBeChecked();
  });

  it('lists selected days in order', () => {
    mockIndexes({
      weekday: [
        { key: 'monday', name: 'Monday', slugs: ['a'] },
        { key: 'friday', name: 'Friday', slugs: ['b'] },
      ],
    });
    renderControls();
    fireEvent.click(button('Any Day'));
    fireEvent.click(checkbox(/Friday/));
    fireEvent.click(checkbox(/Monday/));
    expect(url().get('weekday')).toBe('monday/friday');
    expect(button('Days (2)')).toBeInTheDocument();
  });

  it('selects one distance at a time', () => {
    mockIndexes({
      distance: [
        { key: '5', name: '5 mi', slugs: ['a'] },
        { key: '10', name: '10 mi', slugs: ['a', 'b'] },
      ],
    });
    renderControls('?mode=location');
    fireEvent.click(button('Any Distance'));
    fireEvent.click(button(/^5 mi/));
    expect(url().get('distance')).toBe('5');
    expect(button('5 mi')).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(button('5 mi'));
    fireEvent.click(button(/^10 mi/));
    expect(url().get('distance')).toBe('10');
  });
});

describe('open and closed', () => {
  it.each([
    ['aa', 'other'],
    [undefined, undefined],
  ] as const)(
    'unselect each other when groups are %s',
    (type_groups, group) => {
      mockIndexes({
        type: [
          { group, key: 'closed', name: 'Closed', slugs: ['a'] },
          { group, key: 'open', name: 'Open', slugs: ['b'] },
          { group, key: 'custom', name: 'Custom', slugs: ['b'] },
        ],
      });
      renderControls('?type=custom', { type_groups });
      fireEvent.click(button('Custom'));

      fireEvent.click(checkbox(/Open/));
      expect(url().get('type')).toBe('open/custom');

      fireEvent.click(checkbox(/Closed/));
      expect(checkbox(/Open/)).not.toBeChecked();
      expect(checkbox(/Closed/)).toBeChecked();
      expect(url().get('type')).toBe('closed/custom');

      fireEvent.click(checkbox(/Closed/));
      expect(url().get('type')).toBe('custom');
    }
  );
});

describe('active filters', () => {
  it('is hidden when nothing is active', () => {
    renderControls();
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
  });

  it('removes a single filter', () => {
    renderControls('?type=online/women&weekday=monday&search=foo');
    fireEvent.click(button('Remove Women'));
    expect(url().get('type')).toBe('online');
    fireEvent.click(button('Remove ‘foo’'));
    expect(url().has('search')).toBe(false);
    expect(url().get('weekday')).toBe('monday');
  });

  it('names unknown values so they can be removed', () => {
    renderControls('?type=nonexistent');
    fireEvent.click(button('Remove nonexistent'));
    expect(url().has('type')).toBe(false);
  });

  it('clears everything but the view', () => {
    renderControls('?mode=location&search=foo&distance=5&type=women&view=map');
    expect(button('Remove 5 mi')).toBeInTheDocument();
    fireEvent.click(button('Reset'));
    expect([...url().entries()]).toEqual([['view', 'map']]);
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
  });

  it('discards text that was typed but not submitted', () => {
    renderControls('?mode=location');
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'foo' } });
    fireEvent.click(button('Reset'));
    expect(input).toHaveValue('');
  });

  it('can remove a configured default, and clear back to it', () => {
    renderControls('', {
      defaults: { type: ['women'] },
    } as unknown as Partial<TSMLReactConfig>);
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();

    fireEvent.click(button('Remove Women'));
    expect(url().get('type')).toBe('');
    expect(screen.queryByRole('button', { name: 'Remove Women' })).toBeNull();

    fireEvent.click(button('Reset'));
    expect(button('Remove Women')).toBeInTheDocument();
  });
});
