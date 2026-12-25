import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { locationAutocomplete } from '../../../src/helpers/location-autocomplete';
import type { LocationSuggestion } from '../../../src/helpers/location-autocomplete';
import { useLocationAutocomplete } from '../../../src/hooks/location-autocomplete';

vi.mock('../../../src/helpers/location-autocomplete', () => ({
  locationAutocomplete: vi.fn(),
}));

const autocomplete = vi.mocked(locationAutocomplete);

const sydney: LocationSuggestion = {
  name: 'Sydney',
  address: 'New South Wales, Australia',
  label: 'Sydney, New South Wales, Australia',
};

const melbourne: LocationSuggestion = {
  name: 'Melbourne',
  address: 'Victoria, Australia',
  label: 'Melbourne, Victoria, Australia',
};

async function advanceTimer(milliseconds: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(milliseconds);
  });
}

describe('useLocationAutocomplete', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    autocomplete.mockReset();
    autocomplete.mockResolvedValue([]);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('does not request suggestions when disabled', async () => {
    renderHook(() => useLocationAutocomplete('Sydney', 'test-key', false));

    await advanceTimer(600);

    expect(autocomplete).not.toHaveBeenCalled();
  });

  it('does not request suggestions without an API key', async () => {
    renderHook(() => useLocationAutocomplete('Sydney', '', true));

    await advanceTimer(600);

    expect(autocomplete).not.toHaveBeenCalled();
  });

  it('requires at least three characters', async () => {
    renderHook(() => useLocationAutocomplete('Sy', 'test-key', true));

    await advanceTimer(600);

    expect(autocomplete).not.toHaveBeenCalled();
  });

  it('debounces requests', async () => {
    const { rerender } = renderHook(
      query => useLocationAutocomplete(query, 'test-key', true),
      { initialProps: 'Syd' }
    );

    await advanceTimer(300);

    rerender('Sydney');

    await advanceTimer(599);

    expect(autocomplete).not.toHaveBeenCalled();

    await advanceTimer(1);

    expect(autocomplete).toHaveBeenCalledTimes(1);
    expect(autocomplete).toHaveBeenCalledWith(
      'Sydney',
      'test-key',
      '',
      expect.any(AbortSignal),
      ''
    );
  });

  it('returns matching suggestions', async () => {
    autocomplete.mockResolvedValue([sydney]);

    const { result } = renderHook(() =>
      useLocationAutocomplete('Sydney', 'test-key', true, 'au')
    );

    await advanceTimer(600);

    expect(result.current.suggestions).toEqual([sydney]);
    expect(autocomplete).toHaveBeenCalledWith(
      'Sydney',
      'test-key',
      'au',
      expect.any(AbortSignal),
      ''
    );
  });

  it('requests again when the viewbox changes', async () => {
    const { rerender } = renderHook(
      viewbox =>
        useLocationAutocomplete('Sydney', 'test-key', true, '', viewbox),
      { initialProps: '' }
    );

    await advanceTimer(600);

    rerender('150,-34,152,-33');

    await advanceTimer(600);

    expect(autocomplete).toHaveBeenCalledTimes(2);
    expect(autocomplete).toHaveBeenLastCalledWith(
      'Sydney',
      'test-key',
      '',
      expect.any(AbortSignal),
      '150,-34,152,-33'
    );
  });

  it('cancels pending requests when disabled', async () => {
    const { rerender } = renderHook(
      enabled => useLocationAutocomplete('Sydney', 'test-key', enabled),
      { initialProps: true }
    );

    await advanceTimer(600);

    const signal = autocomplete.mock.calls[0][3];

    rerender(false);

    expect(signal?.aborted).toBe(true);
  });

  it('cancels the debounce timer on unmount', async () => {
    const { unmount } = renderHook(() =>
      useLocationAutocomplete('Sydney', 'test-key', true)
    );

    unmount();

    await advanceTimer(600);

    expect(autocomplete).not.toHaveBeenCalled();
  });

  it('ignores stale responses', async () => {
    let resolveSydney!: (results: LocationSuggestion[]) => void;

    autocomplete
      .mockImplementationOnce(
        () =>
          new Promise(resolve => {
            resolveSydney = resolve;
          })
      )
      .mockResolvedValueOnce([melbourne]);

    const { result, rerender } = renderHook(
      query => useLocationAutocomplete(query, 'test-key', true),
      { initialProps: 'Sydney' }
    );

    await advanceTimer(600);

    rerender('Melbourne');

    await advanceTimer(600);

    expect(result.current.suggestions).toEqual([melbourne]);

    await act(async () => {
      resolveSydney([sydney]);
    });

    expect(result.current.suggestions).toEqual([melbourne]);
  });

  it('clears suggestions when the query is cleared', async () => {
    autocomplete.mockResolvedValue([sydney]);

    const { result, rerender } = renderHook(
      query => useLocationAutocomplete(query, 'test-key', true),
      { initialProps: 'Sydney' }
    );

    await advanceTimer(600);

    expect(result.current.suggestions).toEqual([sydney]);

    rerender('');

    expect(result.current.suggestions).toEqual([]);
  });

  it('allows normal searches when autocomplete fails', async () => {
    autocomplete.mockRejectedValue(new Error('Request failed'));

    const { result } = renderHook(() =>
      useLocationAutocomplete('Sydney', 'test-key', true)
    );

    await advanceTimer(600);

    expect(result.current.suggestions).toEqual([]);
  });
});
