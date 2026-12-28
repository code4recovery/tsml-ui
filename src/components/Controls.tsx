import {
  FormEvent,
  KeyboardEvent,
  MouseEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';

import { useNavigate } from 'react-router-dom';

import {
  analyticsEvent,
  formatSearch,
  formatUrl,
  formatViewbox,
} from '../helpers';
import {
  useData,
  useInput,
  useLocation,
  useLocationAutocomplete,
  useSettings,
} from '../hooks';
import type { LocationSuggestion } from '../helpers';
import {
  controlsCss,
  controlsGroupFirstCss,
  controlsGroupLastCss,
  controlsInputCss,
  controlsInputFirstCss,
  controlsInputSearchSubmitCss,
  controlsSearchDropdownCss,
  dropdownButtonLastCss,
  dropdownCss,
} from '../styles';

import ActiveFilters from './ActiveFilters';
import Dropdown from './Dropdown';
import LocationAutocomplete from './LocationAutocomplete';

export default function Controls() {
  const { capabilities, meetings, slugs } = useData();
  const navigate = useNavigate();
  const { settings, strings } = useSettings();
  const [dropdown, setDropdown] = useState<string>();
  const { input } = useInput();
  const { bounds } = useLocation();
  const [search, setSearch] = useState(input.search);
  const searchInput = useRef<HTMLInputElement>(null);

  const [autocompleteOpen, setAutocompleteOpen] = useState(false);
  const [activeSuggestion, setActiveSuggestion] = useState(-1);

  const autocompleteId = useId();

  const autocompleteEnabled =
    input.mode === 'location' && Boolean(settings.locationiq_api_key);

  const { suggestions } = useLocationAutocomplete(
    search,
    settings.locationiq_api_key,
    autocompleteEnabled && autocompleteOpen,
    formatViewbox(bounds)
  );

  const showSuggestions =
    autocompleteEnabled && autocompleteOpen && suggestions.length > 0;

  // get available search options based on capabilities
  const modes = settings.modes
    .filter(mode => mode !== 'location' || capabilities.coordinates)
    .filter(
      mode =>
        mode !== 'me' || (capabilities.coordinates && capabilities.geolocation)
    );

  // get available dropdowns
  const dropdowns = settings.filters
    .filter(filter => capabilities[filter])
    .filter(filter => filter !== 'region' || input.mode === 'search');

  // get available views
  const views = settings.views.filter(
    view => view !== 'map' || capabilities.coordinates
  );

  // whether to show the views segmented button
  const canShowViews = views.length > 1;

  // add click listener for dropdowns (in lieu of including bootstrap js + jquery)
  useEffect(() => {
    document.body.addEventListener('click', closeDropdown);
    return () => {
      document.body.removeEventListener('click', closeDropdown);
    };
  }, [document]);

  // search effect
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!input.search) return;
      analyticsEvent({
        category: 'search',
        action: input.mode,
        label: input.search,
      });
    }, 2000);
    return () => clearTimeout(timer);
  }, [input.search]);

  // update global state when search changes
  useEffect(() => {
    if (!searchInput.current) return;

    if (input.mode !== 'search') return;

    const { value } = searchInput.current;

    if (value === input.search) return;

    navigate(formatUrl({ ...input, search: value }, settings));
    // eslint-disable-next-line react-hooks/refs
  }, [searchInput.current?.value]);

  // update search when global state changes
  useEffect(() => {
    if (!searchInput.current || searchInput.current.value === input.search)
      return;

    setSearch(input.search);
  }, [input.search]);

  // close current dropdown (on body click)
  const closeAutocomplete = () => {
    setAutocompleteOpen(false);
    setActiveSuggestion(-1);
  };

  // close current dropdown (on body click)
  const closeDropdown = () => {
    setDropdown(undefined);
    closeAutocomplete();
  };

  // submit a location search
  const submitLocationSearch = (value: string) => {
    closeAutocomplete();

    if (!value) {
      slugs.forEach(slug => {
        meetings[slug].distance = undefined;
      });
    }

    navigate(formatUrl({ ...input, search: value }, settings));
  };

  // apply a location suggestion through the existing location search
  const selectSuggestion = (suggestion: LocationSuggestion) => {
    const value = formatSearch(suggestion.label);

    setSearch(value);
    submitLocationSearch(value);
  };

  // near location search
  const locationSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (input.mode !== 'location') return;

    submitLocationSearch(search);
  };

  const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (!autocompleteEnabled || e.nativeEvent.isComposing) return;

    if (e.key === 'Escape' && autocompleteOpen) {
      e.preventDefault();
      closeAutocomplete();
      return;
    }

    if (!showSuggestions) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setActiveSuggestion(previous =>
          previous < suggestions.length - 1 ? previous + 1 : 0
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setActiveSuggestion(previous =>
          previous > 0 ? previous - 1 : suggestions.length - 1
        );
        break;

      case 'Enter':
        if (activeSuggestion >= 0 && suggestions[activeSuggestion]) {
          e.preventDefault();
          selectSuggestion(suggestions[activeSuggestion]);
        }
        break;
    }
  };

  // reset search, mode, and filters
  const clearAll = (cleared: TSMLReactConfig['defaults']) => {
    closeAutocomplete();

    slugs.forEach(slug => {
      meetings[slug].distance = undefined;
    });

    // discard text that was typed but not submitted
    if (input.search === cleared.search) {
      setSearch(cleared.search);
    }

    navigate(formatUrl({ ...cleared }, settings));
  };

  // set search mode dropdown and reset distances
  const setMode = (e: MouseEvent, mode: 'search' | 'location' | 'me') => {
    e.preventDefault();

    closeAutocomplete();

    slugs.forEach(slug => {
      meetings[slug].distance = undefined;
    });

    if (mode === 'me') {
      setSearch('');
    } else if (mode === 'location') {
      // sync local with state
      setSearch(input.search);
    }

    // focus after waiting for disabled to clear
    setTimeout(() => searchInput.current?.focus(), 100);

    const newInput = {
      ...input,
      distance:
        mode === 'search'
          ? undefined
          : (input.distance ?? settings.distance_default),
      mode,
      region: mode === 'search' ? input.region : [],
      search,
    };

    navigate(formatUrl(newInput, settings));
  };

  return !slugs.length ? null : (
    <>
      <div css={controlsCss}>
        <form onSubmit={locationSearch} css={dropdownCss}>
          <fieldset role="group">
            <input
              aria-label={strings.modes[input.mode]}
              aria-autocomplete={autocompleteEnabled ? 'list' : undefined}
              aria-controls={showSuggestions ? autocompleteId : undefined}
              aria-expanded={autocompleteEnabled ? showSuggestions : undefined}
              aria-activedescendant={
                showSuggestions &&
                activeSuggestion >= 0 &&
                activeSuggestion < suggestions.length
                  ? `${autocompleteId}-${activeSuggestion}`
                  : undefined
              }
              autoComplete={autocompleteEnabled ? 'off' : undefined}
              css={modes.length > 1 ? controlsInputFirstCss : controlsInputCss}
              disabled={input.mode === 'me'}
              onChange={e => {
                setSearch(formatSearch(e.target.value));
                setActiveSuggestion(-1);
                setAutocompleteOpen(autocompleteEnabled);
                setDropdown(undefined);
              }}
              onKeyDown={handleSearchKeyDown}
              onBlur={closeAutocomplete}
              placeholder={strings.modes[input.mode]}
              ref={searchInput}
              role={autocompleteEnabled ? 'combobox' : undefined}
              spellCheck="false"
              type="search"
              value={search}
            />
            <input type="submit" hidden css={controlsInputSearchSubmitCss} />
            {modes.length > 1 && (
              <button
                aria-label={strings.modes[input.mode]}
                css={dropdownButtonLastCss}
                onClick={e => {
                  setDropdown(dropdown === 'search' ? undefined : 'search');
                  e.stopPropagation();
                }}
                type="button"
              />
            )}
          </fieldset>

          {showSuggestions && (
            <LocationAutocomplete
              id={autocompleteId}
              label={strings.modes.location}
              suggestions={suggestions}
              activeSuggestion={activeSuggestion}
              onSelect={selectSuggestion}
            />
          )}

          {modes.length > 1 && (
            <div
              css={controlsSearchDropdownCss}
              style={{
                display: dropdown === 'search' ? 'block' : 'none',
              }}
            >
              {modes.map(mode => (
                <div
                  className="tsml-dropdown__item"
                  data-active={input.mode === mode}
                  key={mode}
                >
                  <button
                    className="tsml-dropdown__button"
                    onClick={e => setMode(e, mode)}
                  >
                    {strings.modes[mode]}
                  </button>
                </div>
              ))}
            </div>
          )}
        </form>
        {input.mode !== 'search' && (
          <Dropdown
            defaultValue={strings.distance_any}
            filter="distance"
            open={dropdown === 'distance'}
            setDropdown={setDropdown}
          />
        )}
        {dropdowns.map(filter => (
          <div key={filter}>
            <Dropdown
              defaultValue={
                strings[`${filter}_any` as keyof typeof strings] as string
              }
              filter={filter}
              open={dropdown === filter}
              setDropdown={setDropdown}
            />
          </div>
        ))}
        {canShowViews && (
          <div role="group">
            {views.map((view, index) => (
              <button
                css={index ? controlsGroupLastCss : controlsGroupFirstCss}
                data-active={input.view === view}
                key={view}
                onClick={() =>
                  navigate(formatUrl({ ...input, view }, settings))
                }
                type="button"
              >
                {strings.views[view]}
              </button>
            ))}
          </div>
        )}
      </div>
      <ActiveFilters onClear={clearAll} />
    </>
  );
}
