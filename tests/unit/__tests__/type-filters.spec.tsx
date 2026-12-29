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
          children: [{ key: 'downtown', name: 'Downtown', slugs: ['a'] }],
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
  it('selects one item, or several with the command key', () => {
    renderControls();
    fireEvent.click(button('Anywhere'));
    fireEvent.click(button('Expand'));
    expect(button('Collapse')).toBeInTheDocument();

    const downtown = screen.getByText('Downtown');
    fireEvent.click(button(/^City/));
    expect(url().get('region')).toBe('city');
    fireEvent.click(downtown, { metaKey: true });
    expect(url().get('region')).toBe('city/downtown');
    fireEvent.click(downtown, { metaKey: true });
    expect(url().get('region')).toBe('city');
  });
});

describe('active filters', () => {
  it('is hidden when nothing is active', () => {
    renderControls();
    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
  });

  it('groups OR selections and separates AND groups', () => {
    renderControls('?region=city/downtown&type=women/young-people/spanish');
    const filterGroups = () =>
      [...document.querySelectorAll('.tsml-filter-group')].map(group =>
        [...group.querySelectorAll('.tsml-chip')].map(chip => chip.textContent)
      );

    expect(filterGroups()).toEqual([
      ['City', 'Downtown'],
      ['Women', 'Young People'],
      ['Spanish'],
    ]);
    expect(screen.getAllByText('OR', { exact: true })).toHaveLength(2);
    expect(screen.getAllByText('AND', { exact: true })).toHaveLength(2);

    fireEvent.click(button('Remove Young People'));
    expect(filterGroups()).toEqual([
      ['City', 'Downtown'],
      ['Women'],
      ['Spanish'],
    ]);
    expect(screen.getAllByText('OR', { exact: true })).toHaveLength(1);
    expect(url().get('type')).toBe('women/spanish');
  });

  it('keeps attendance and ungrouped types in separate AND groups', () => {
    renderControls('?type=online/custom/women/young-people');
    const groups = [...document.querySelectorAll('.tsml-filter-group')];
    expect(
      groups.map(group => group.querySelectorAll('.tsml-chip').length)
    ).toEqual([1, 1, 2]);
    expect(screen.getAllByText('AND', { exact: true })).toHaveLength(2);
    expect(screen.getAllByText('OR', { exact: true })).toHaveLength(1);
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
    fireEvent.click(button('Clear all'));
    expect([...url().entries()]).toEqual([['view', 'map']]);
    expect(screen.getByRole('searchbox')).toHaveValue('');
    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();
  });

  it('discards text that was typed but not submitted', () => {
    renderControls('?mode=location');
    const input = screen.getByRole('searchbox');
    fireEvent.change(input, { target: { value: 'foo' } });
    fireEvent.click(button('Clear all'));
    expect(input).toHaveValue('');
  });

  it('can remove a configured default, and clear back to it', () => {
    renderControls('', {
      defaults: { type: ['women'] },
    } as unknown as Partial<TSMLReactConfig>);
    expect(screen.queryByRole('button', { name: 'Clear all' })).toBeNull();

    fireEvent.click(button('Remove Women'));
    expect(url().get('type')).toBe('');
    expect(screen.queryByRole('button', { name: 'Remove Women' })).toBeNull();

    fireEvent.click(button('Clear all'));
    expect(button('Remove Women')).toBeInTheDocument();
  });
});
