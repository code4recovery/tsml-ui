export interface LocationSuggestion {
  name: string;
  address: string;
  label: string;
}

interface LocationIQResult {
  display_place?: string;
  display_address?: string;
  display_name: string;
}

export async function locationAutocomplete(
  query: string,
  apiKey: string,
  countrycodes = '',
  signal?: AbortSignal
): Promise<LocationSuggestion[]> {
  const params = new URLSearchParams({
    key: apiKey,
    q: query,
    limit: '5',
  });

  if (countrycodes) {
    params.set('countrycodes', countrycodes);
  }

  const response = await fetch(
    `https://api.locationiq.com/v1/autocomplete?${params}`,
    { signal }
  );

  if (response.status === 404) return [];

  if (!response.ok) {
    throw new Error(`Location autocomplete failed: ${response.status}`);
  }

  const results: LocationIQResult[] = await response.json();

  if (!Array.isArray(results)) {
    throw new Error('Invalid location autocomplete response');
  }

  return results
    .filter(
      result =>
        typeof result?.display_name === 'string' &&
        result.display_name.trim().length > 0
    )
    .map(result => ({
      name:
        typeof result.display_place === 'string' && result.display_place
          ? result.display_place
          : result.display_name,
      address:
        typeof result.display_place === 'string' &&
        result.display_place &&
        typeof result.display_address === 'string'
          ? result.display_address
          : '',
      label: result.display_name,
    }));
}
