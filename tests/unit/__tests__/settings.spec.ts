import { renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { SettingsProvider, useSettings } from '../../../src/hooks';
import { defaults } from '../../../src/hooks/settings';
import { en } from '../../../src/i18n';

describe('settings', () => {
  let languageGetter: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    languageGetter = vi.spyOn(window.navigator, 'language', 'get');
  });

  const renderSettings = (
    userSettings?: Partial<TSMLReactConfig>,
    locationiq?: string
  ) => {
    return renderHook(() => useSettings(), {
      wrapper: ({ children }) =>
        createElement(
          SettingsProvider,
          { locationiq, userSettings: userSettings as TSMLReactConfig },
          children
        ),
    });
  };

  it('should import flags', () => {
    const flags = ['O', 'C'];
    // const { settings } = mergeSettings({ flags });
    // expect(settings.flags).toEqual(flags);
  });

  it('should import empty flags', () => {
    const flags: string[] = [];
    // const { settings } = mergeSettings({ flags });
    // expect(settings.flags).toEqual(flags);
  });

  it('should import user columns', () => {
    const columns = ['name'];
    // const { settings } = mergeSettings({
    //   columns,
    // });
    // expect(settings.columns).toEqual(columns);
  });

  it('should import user columns', () => {
    const columns = ['name'];
    // const { settings } = mergeSettings({ columns });
    // expect(settings.columns).toEqual(columns);
  });

  it('should import user filters', () => {
    const filters = ['region'] as TSMLReactConfig['filters'];
    // const { settings } = mergeSettings({ filters });
    // expect(settings.filters).toEqual(filters);
  });

  it('should import user params', () => {
    const params = ['search'] as TSMLReactConfig['params'];
    // const { settings } = mergeSettings({ params });
    // expect(settings.params).toEqual(params);
  });

  it('should import user times', () => {
    const times = ['morning'] as TSMLReactConfig['times'];
    // const { settings } = mergeSettings({ times });
    // expect(settings.times).toEqual(times);
  });

  it('should import user weekdays', () => {
    const weekdays = [
      'domingo',
      'lunes',
      'martes',
      'miercoles',
      'jueves',
      'viernes',
      'sabado',
    ];
    //   const { settings } = mergeSettings({ weekdays });
    //   expect(settings.weekdays).toEqual(weekdays);
  });

  it('falls back to english when navigator.language is unsupported', () => {
    languageGetter.mockReturnValue('zz');
    const { result } = renderSettings();
    expect(result.current.settings.language).toBe('en');
  });

  it('uses navigator.language when no language is configured', () => {
    languageGetter.mockReturnValue('es-MX');
    const { result } = renderSettings();
    expect(result.current.settings.language).toBe('es');
  });

  it('uses tsml_react_config language when set, ignoring navigator.language', () => {
    languageGetter.mockReturnValue('en-US');
    const { result } = renderSettings({ language: 'fr' });
    expect(result.current.settings.language).toBe('fr');
  });

  it('fills missing keys from english for a partial translation', () => {
    // reproduces #526: a partial strings object (e.g. injected by the
    // WordPress plugin) omits required keys like title, which crashed the UI
    languageGetter.mockReturnValue('af-ZA');
    const { result } = renderSettings({
      strings: { af: { modes: { search: 'Soek' } } },
    } as unknown as Partial<TSMLReactConfig>);
    expect(result.current.settings.language).toBe('af');
    // provided key overrides english
    expect(result.current.strings.modes.search).toBe('Soek');
    // sibling within the same partial object still falls back
    expect(result.current.strings.modes.location).toBe(en.modes.location);
    // top-level key absent from the partial object falls back instead of crashing
    expect(result.current.strings.title).toEqual(en.title);
  });

  it('does not mutate the shared defaults when resolving the language', () => {
    languageGetter.mockReturnValue('es-MX');
    renderSettings();
    expect(defaults.language).toBe('en');
  });
  
  it('disables location autocomplete by default', () => {
    const { result } = renderSettings();

    expect(result.current.settings.locationiq_api_key).toBe('');
    expect(result.current.settings.locationiq_countrycodes).toEqual([]);
  });

  it('trims the LocationIQ API key', () => {
    const { result } = renderSettings({
      locationiq_api_key: '  test-api-key  ',
    });

    expect(result.current.settings.locationiq_api_key).toBe(
      'test-api-key'
    );
  });

  it('uses the data-locationiq key without other configuration', () => {
    const { result } = renderSettings(undefined, ' attribute-key ');

    expect(result.current.settings.locationiq_api_key).toBe('attribute-key');
    expect(defaults.locationiq_api_key).toBe('');
  });

  it('prefers the data-locationiq key over tsml_react_config', () => {
    const { result } = renderSettings(
      { locationiq_api_key: 'config-key' },
      'attribute-key'
    );

    expect(result.current.settings.locationiq_api_key).toBe('attribute-key');
  });

  it('falls back to tsml_react_config when data-locationiq is blank', () => {
    const { result } = renderSettings(
      { locationiq_api_key: 'config-key' },
      ' '
    );

    expect(result.current.settings.locationiq_api_key).toBe('config-key');
  });

  it('normalises LocationIQ country codes', () => {
    const { result } = renderSettings({
      locationiq_countrycodes: [' AU ', 'NZ', 'Us', 'gb'],
    });

    expect(result.current.settings.locationiq_countrycodes).toEqual([
      'au',
      'nz',
      'us',
      'gb',
    ]);
  });

  it('discards invalid LocationIQ country codes', () => {
    const { result } = renderSettings({
      locationiq_countrycodes: [
        'AU',
        '',
        'AUS',
        '1a',
        'a1',
        '123',
        null,
        42,
        false,
        'NZ',
      ] as unknown as string[],
    });

    expect(result.current.settings.locationiq_countrycodes).toEqual([
      'au',
      'nz',
    ]);
  });

  it('rejects invalid LocationIQ configuration types', () => {
    const { result } = renderSettings({
      locationiq_api_key: 123,
      locationiq_countrycodes: 'au,nz',
    } as unknown as Partial<TSMLReactConfig>);

    expect(result.current.settings.locationiq_api_key).toBe('');
    expect(result.current.settings.locationiq_countrycodes).toEqual([]);
  });

  it('does not mutate the supplied LocationIQ country codes', () => {
    const countrycodes = [' AU ', 'NZ'];

    renderSettings({
      locationiq_countrycodes: countrycodes,
    });

    expect(countrycodes).toEqual([' AU ', 'NZ']);
    expect(defaults.locationiq_countrycodes).toEqual([]);
  });
});
