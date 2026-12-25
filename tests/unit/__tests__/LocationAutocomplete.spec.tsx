import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LocationAutocomplete from '../../../src/components/LocationAutocomplete';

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

describe('LocationAutocomplete', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders an accessible listbox', () => {
    render(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={suggestions}
        activeSuggestion={-1}
        onSelect={vi.fn()}
      />
    );

    expect(screen.getByRole('listbox', { name: 'Near location' })).toBeTruthy();

    expect(screen.getAllByRole('option')).toHaveLength(2);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('selects a suggestion when clicked', () => {
    const onSelect = vi.fn();

    render(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={suggestions}
        activeSuggestion={-1}
        onSelect={onSelect}
      />
    );

    fireEvent.click(screen.getByText('Sydney'));

    expect(onSelect).toHaveBeenCalledWith(suggestions[0]);
  });

  it('does not select a suggestion on hover', () => {
    const onSelect = vi.fn();

    render(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={suggestions}
        activeSuggestion={-1}
        onSelect={onSelect}
      />
    );

    const option = screen.getAllByRole('option')[0];

    fireEvent.mouseEnter(option);

    expect(option.getAttribute('aria-selected')).toBe('false');
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('marks the active suggestion and scrolls it into view', () => {
    const scrollIntoView = vi.fn();

    const { rerender } = render(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={suggestions}
        activeSuggestion={-1}
        onSelect={vi.fn()}
      />
    );

    const options = screen.getAllByRole('option');

    options[1].scrollIntoView = scrollIntoView;

    rerender(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={suggestions}
        activeSuggestion={1}
        onSelect={vi.fn()}
      />
    );

    expect(options[0].getAttribute('aria-selected')).toBe('false');
    expect(options[1].getAttribute('aria-selected')).toBe('true');
    expect(options[1].id).toBe('locations-1');

    expect(scrollIntoView).toHaveBeenCalledWith({
      block: 'nearest',
    });
  });
  
    it('renders a suggestion without a secondary address', () => {
    const suggestion = {
      name: 'Canberra',
      address: '',
      label: 'Canberra',
    };

    render(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={[suggestion]}
        activeSuggestion={-1}
        onSelect={vi.fn()}
      />
    );

    expect(screen.getAllByRole('option')).toHaveLength(1);
    expect(screen.getByRole('option').textContent?.trim()).toBe(
      'Canberra'
    );
  });

  it('prevents mouse down from moving focus away from the input', () => {
    const onSelect = vi.fn();

    render(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={suggestions}
        activeSuggestion={-1}
        onSelect={onSelect}
      />
    );

    const option = screen.getAllByRole('option')[0];

    expect(fireEvent.mouseDown(option)).toBe(false);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('selects the correct suggestion when multiple options exist', () => {
    const onSelect = vi.fn();

    render(
      <LocationAutocomplete
        id="locations"
        label="Near location"
        suggestions={suggestions}
        activeSuggestion={-1}
        onSelect={onSelect}
      />
    );

    fireEvent.click(screen.getAllByRole('option')[1]);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(suggestions[1]);
  });
});
