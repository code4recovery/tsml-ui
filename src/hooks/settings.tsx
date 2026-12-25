import { createContext, PropsWithChildren, useContext, useMemo } from 'react';

import merge from 'deepmerge';
import { Settings } from 'luxon';

import { de, en, es, fr, ja, lv, nl, pt, sk, sv, th } from '../i18n';

// override these on your page with tsml_react_config
export const defaults: TSMLReactConfig = {
  cache: false,
  calendar_enabled: true,
  columns: ['time', 'distance', 'name', 'location_group', 'address', 'region'],
  conference_providers: {
    'bluejeans.com': 'Bluejeans',
    'discord.gg': 'Discord',
    'freeconference.com': 'Free Conference',
    'freeconferencecall.com': 'FreeConferenceCall',
    'goto.com': 'GoTo',
    'gotomeet.me': 'GoTo',
    'gotomeeting.com': 'GoTo',
    'horizon.meta.com': 'Virtual Reality',
    'maps.secondlife.com': 'Virtual Reality',
    'meet.google.com': 'Google Meet',
    'meet.jit.si': 'Jitsi',
    'meetings.dialpad.com': 'Dialpad',
    'signal.group': 'Signal',
    'skype.com': 'Skype',
    'slurl.com': 'Virtual Reality',
    'teams.live.com': 'Teams',
    'teams.microsoft.com': 'Teams',
    'vrchat.com': 'Virtual Reality',
    'webex.com': 'WebEx',
    'zoho.com': 'Zoho',
    'zoom.us': 'Zoom',
  },
  defaults: {
    distance: undefined,
    meeting: undefined,
    mode: 'search',
    region: [],
    search: '',
    time: [],
    type: [],
    view: 'table',
    weekday: [],
  },
  distance_default: 5,
  distance_options: [1, 2, 5, 10, 15, 25, 50, 100],
  distance_unit: 'mi', // mi or km
  duration: 60,
  feedback_emails: [], // email addresses for update meeting info button
  filters: ['region', 'weekday', 'time', 'type'],
  in_person_types: [
    'BA',
    'BRK',
    'CAN',
    'CF',
    'AL-AN',
    'AL',
    'FF',
    'OUT',
    'SM',
    'X',
    'XB',
  ],
  language: 'en', // fallback language
  locationiq_api_key: '',
  locationiq_countrycodes: [],
  map: {
    markers: {
      geocode: {
        html: `<svg viewBox="-1.1 -1.086 43.182 63.273"><path fill="#2c78b3" stroke="#2c52b3" stroke-width="3" d="M20.5.5c11.046 0 20 8.656 20 19.333 0 10.677-12.059 21.939-20 38.667C14.881 44.067.5 30.511.5 19.833.5 9.156 9.454.5 20.5.5z"/></svg>`,
        height: 38.4,
        width: 26,
      },
      geolocation: {
        html: `<div style="background-color: var(--link); border-radius: 50%; border: 2px solid white; cursor: default; height: 16px; width: 16px;"></div>`,
        height: 16,
        width: 16,
      },
      location: {
        html: `<svg viewBox="-1.1 -1.086 43.182 63.273"><path fill="#f76458" stroke="#b3382c" stroke-width="3" d="M20.5.5c11.046 0 20 8.656 20 19.333 0 10.677-12.059 21.939-20 38.667C14.881 44.067.5 30.511.5 19.833.5 9.156 9.454.5 20.5.5z"/></svg>`,
        height: 38.4,
        width: 26,
      },
    },
    tiles: {
      attribution: `&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors`,
      url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    },
  },
  modes: ['search', 'location', 'me'],
  now_offset: -10, // "now" includes meetings that started in the last 10 minutes
  params: ['search', 'mode', 'view', 'meeting'], //input other than filters
  show: {
    controls: true, // whether to show search + dropdowns + list/map
    title: true, // whether to display the title h1
  },
  strings: {
    de,
    en,
    es,
    fr,
    ja,
    lv,
    nl,
    pt,
    sk,
    sv,
    th,
  },
  times: ['morning', 'midday', 'evening', 'night', 'appointment'],
  use_location_name_and_address_for_directions: false,
  views: ['table', 'map'],
  weekdays: [
    'sunday',
    'monday',
    'tuesday',
    'wednesday',
    'thursday',
    'friday',
    'saturday',
  ],
};

const SettingsContext = createContext<{
  settings: TSMLReactConfig;
  strings: Translation;
}>({ settings: defaults, strings: en });

export const useSettings = () => useContext(SettingsContext);

export const SettingsProvider = ({
  children,
  locationiq,
  userSettings,
}: PropsWithChildren<{
  locationiq?: string;
  userSettings?: TSMLReactConfig;
}>) => {
  const value = useMemo(() => {
    const settings = userSettings
      ? merge(defaults, userSettings)
      : { ...defaults };

    // flags can be specified to override the default. also [] means unset
    if (!Array.isArray(settings.flags)) {
      settings.flags = ['M', 'W'];
    }
    // Normalise LocationIQ configuration (data-locationiq takes precedence)
    settings.locationiq_api_key =
      locationiq?.trim() ||
      (typeof settings.locationiq_api_key === 'string'
        ? settings.locationiq_api_key.trim()
        : '');

    settings.locationiq_countrycodes = Array.isArray(
      settings.locationiq_countrycodes
    )
      ? settings.locationiq_countrycodes
          .filter((code): code is string => typeof code === 'string')
          .map(code => code.trim().toLowerCase())
          .filter(code => /^[a-z]{2}$/.test(code))
      : [];

    // columns can be specified to override the default
    if (userSettings) {
      if (Array.isArray(userSettings.columns)) {
        settings.columns = userSettings.columns;
      }
      if (Array.isArray(userSettings.filters)) {
        settings.filters = userSettings.filters;
      }
      if (Array.isArray(userSettings.params)) {
        settings.params = userSettings.params;
      }
      if (Array.isArray(userSettings.times)) {
        settings.times = userSettings.times;
      }
      if (Array.isArray(userSettings.weekdays)) {
        settings.weekdays = userSettings.weekdays;
      }
    }

    // try to use browser language if not set
    if (!userSettings?.language) {
      const preferredLanguage = navigator.language.substring(0, 2);
      settings.language = preferredLanguage as Lang;
    }

    // fall back to default
    if (!(settings.language in settings.strings)) {
      console.warn(`TSML UI language "${settings.language}" not found`);
      settings.language = defaults.language;
    }

    // fill in any missing strings
    const strings = merge(
      settings.strings[defaults.language],
      settings.strings[settings.language]
    );

    // set Luxon's locale for time formatting
    Settings.defaultLocale = settings.language;

    return { settings, strings };
  }, [locationiq, userSettings]);

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
};
