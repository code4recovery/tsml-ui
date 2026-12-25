import { useEffect, useRef } from 'react';

import type { LocationSuggestion } from '../helpers';

import { locationAutocompleteCss } from '../styles';

interface LocationAutocompleteProps {
  id: string;
  label: string;
  suggestions: LocationSuggestion[];
  activeSuggestion: number;
  onSelect: (suggestion: LocationSuggestion) => void;
}

export default function LocationAutocomplete({
  id,
  label,
  suggestions,
  activeSuggestion,
  onSelect,
}: LocationAutocompleteProps) {
  const optionRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    if (activeSuggestion < 0) return;

    optionRefs.current[activeSuggestion]?.scrollIntoView({
      block: 'nearest',
    });
  }, [activeSuggestion]);

  return (
    <div
      css={locationAutocompleteCss}
      className="tsml-location-autocomplete"
      id={id}
      role="listbox"
      aria-label={label}
      onMouseDown={e => e.preventDefault()}
    >
      {suggestions.map((suggestion, index) => (
        <div
          aria-selected={activeSuggestion === index}
          className="tsml-location-autocomplete__option"
          data-active={activeSuggestion === index}
          id={`${id}-${index}`}
          key={`${suggestion.label}-${index}`}
          ref={element => {
            optionRefs.current[index] = element;
          }}
          role="option"
          onClick={() => onSelect(suggestion)}
        >
          <div className="tsml-location-autocomplete__name">
            {suggestion.name}
          </div>

          {suggestion.address && (
            <div className="tsml-location-autocomplete__address">
              {suggestion.address}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
