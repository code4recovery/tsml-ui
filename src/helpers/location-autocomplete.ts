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

// only suggest places and major points of interest, not businesses (OpenStreetMap class:type)
const TAGS = [
  'aeroway:aerodrome',
  'amenity:college',
  'amenity:hospital',
  'amenity:university',
  'boundary:administrative',
  'leisure:park',
  'leisure:stadium',
  'place:*',
  'railway:station',
  'tourism:attraction',
  'tourism:museum',
  'tourism:theme_park',
  'tourism:zoo',
];

export async function locationAutocomplete(
  query: string,
  apiKey: string,
  countrycodes = '',
  signal?: AbortSignal,
  viewbox = ''
): Promise<LocationSuggestion[]> {
  const params = new URLSearchParams({
    dedupe: '1',
    key: apiKey,
    limit: '5',
    q: query,
    tag: TAGS.join(','),
  });

  if (countrycodes) {
    params.set('countrycodes', countrycodes);
  }

  // viewbox has no effect on results unless bounded is also set
  if (viewbox) {
    params.set('bounded', '1');
    params.set('viewbox', viewbox);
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
