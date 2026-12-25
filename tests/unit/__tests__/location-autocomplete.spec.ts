import { afterEach, describe, expect, it, vi } from 'vitest';

import { locationAutocomplete } from '../../../src/helpers/location-autocomplete';

const result = {
  display_place: 'Sydney',
  display_address: 'New South Wales, Australia',
  display_name: 'Sydney, New South Wales, Australia',
};

describe('locationAutocomplete', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns formatted location suggestions', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([result])));

    await expect(locationAutocomplete('Sydney', 'test-key')).resolves.toEqual([
      {
        name: 'Sydney',
        address: 'New South Wales, Australia',
        label: 'Sydney, New South Wales, Australia',
      },
    ]);
  });

  it('includes the query, API key, limit and country codes', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json([]));

    vi.stubGlobal('fetch', fetchMock);

    await locationAutocomplete('Café & Park', 'test-key', 'au,nz');

    const url = new URL(fetchMock.mock.calls[0][0]);

    expect(url.origin).toBe('https://api.locationiq.com');
    expect(url.pathname).toBe('/v1/autocomplete');
    expect(url.searchParams.get('q')).toBe('Café & Park');
    expect(url.searchParams.get('key')).toBe('test-key');
    expect(url.searchParams.get('limit')).toBe('5');
    expect(url.searchParams.get('countrycodes')).toBe('au,nz');
  });

  it('requests places and points of interest without duplicates', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json([]));

    vi.stubGlobal('fetch', fetchMock);

    await locationAutocomplete('Sydney', 'test-key');

    const url = new URL(fetchMock.mock.calls[0][0]);
    const tags = url.searchParams.get('tag')?.split(',');

    expect(url.searchParams.get('dedupe')).toBe('1');
    expect(tags).toContain('place:*');
    expect(tags).toContain('amenity:university');
    expect(tags).not.toContain('amenity:*');
    expect(tags?.some(tag => tag.startsWith('shop:'))).toBe(false);
  });

  it('omits empty country codes', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json([]));

    vi.stubGlobal('fetch', fetchMock);

    await locationAutocomplete('Sydney', 'test-key');

    const url = new URL(fetchMock.mock.calls[0][0]);

    expect(url.searchParams.has('countrycodes')).toBe(false);
  });

  it('restricts results to the viewbox', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json([]));

    vi.stubGlobal('fetch', fetchMock);

    await locationAutocomplete(
      'Sydney',
      'test-key',
      '',
      undefined,
      '150,-34,152,-33'
    );

    const url = new URL(fetchMock.mock.calls[0][0]);

    expect(url.searchParams.get('bounded')).toBe('1');
    expect(url.searchParams.get('viewbox')).toBe('150,-34,152,-33');
  });

  it('omits bounded when there is no viewbox', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json([]));

    vi.stubGlobal('fetch', fetchMock);

    await locationAutocomplete('Sydney', 'test-key');

    const url = new URL(fetchMock.mock.calls[0][0]);

    expect(url.searchParams.has('bounded')).toBe(false);
    expect(url.searchParams.has('viewbox')).toBe(false);
  });

  it('passes the abort signal to fetch', async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json([]));
    const controller = new AbortController();

    vi.stubGlobal('fetch', fetchMock);

    await locationAutocomplete('Sydney', 'test-key', '', controller.signal);

    expect(fetchMock).toHaveBeenCalledWith(expect.any(String), {
      signal: controller.signal,
    });
  });

  it('uses the display name when the place is unavailable', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        Response.json([
          {
            display_name: 'Sydney, Australia',
            display_address: 'Australia',
          },
        ])
      )
    );

    await expect(locationAutocomplete('Sydney', 'test-key')).resolves.toEqual([
      {
        name: 'Sydney, Australia',
        address: '',
        label: 'Sydney, Australia',
      },
    ]);
  });

  it('ignores results without a valid display name', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue(
          Response.json([{}, null, { display_name: '' }, result])
        )
    );

    const suggestions = await locationAutocomplete('Sydney', 'test-key');

    expect(suggestions).toHaveLength(1);
    expect(suggestions[0].name).toBe('Sydney');
  });

  it('returns an empty array when no locations are found', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status: 404 }))
    );

    await expect(locationAutocomplete('Sydney', 'test-key')).resolves.toEqual(
      []
    );
  });

  it.each([401, 429, 500])('rejects HTTP %i responses', async status => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response(null, { status }))
    );

    await expect(locationAutocomplete('Sydney', 'test-key')).rejects.toThrow(
      `Location autocomplete failed: ${status}`
    );
  });

  it('rejects malformed responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(Response.json({ error: 'Invalid response' }))
    );

    await expect(locationAutocomplete('Sydney', 'test-key')).rejects.toThrow(
      'Invalid location autocomplete response'
    );
  });
});
