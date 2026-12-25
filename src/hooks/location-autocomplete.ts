import { useEffect, useState } from 'react';

import { locationAutocomplete } from '../helpers/location-autocomplete';
import type { LocationSuggestion } from '../helpers/location-autocomplete';

const DEBOUNCE_MS = 600;
const MIN_QUERY_LENGTH = 3;

export function useLocationAutocomplete(
  query: string,
  apiKey: string,
  enabled = false,
  countrycodes = '',
  viewbox = ''
) {
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);

  const normalizedQuery = query.trim();

  useEffect(() => {
    setSuggestions([]);

    if (!enabled || !apiKey || normalizedQuery.length < MIN_QUERY_LENGTH) {
      return;
    }

    const controller = new AbortController();

    const timer = setTimeout(async () => {
      try {
        const results = await locationAutocomplete(
          normalizedQuery,
          apiKey,
          countrycodes,
          controller.signal,
          viewbox
        );

        if (!controller.signal.aborted) {
          setSuggestions(results);
        }
      } catch {
        // Allow normal location searches if autocomplete is unavailable
        if (!controller.signal.aborted) {
          setSuggestions([]);
        }
      }
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [normalizedQuery, apiKey, enabled, countrycodes, viewbox]);

  return { suggestions };
}
