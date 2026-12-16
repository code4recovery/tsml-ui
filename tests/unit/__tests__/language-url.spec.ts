import { describe, expect, it } from 'vitest';

import { formatUrl } from '../../../src/helpers/format-url';
import { validateInput } from '../../../src/helpers/validate-input';
import { defaults } from '../../../src/hooks';

function withLanguageDefault(...language: string[]): TSMLReactConfig {
  return { ...defaults, defaults: { ...defaults.defaults, language } };
}

const parse = (query: string, settings = defaults) =>
  validateInput(new URLSearchParams(query), settings);

describe('language URL parsing and serialisation', () => {
  it('defaults to an unfiltered language selection', () => {
    expect(parse('').language).toEqual([]);
  });

  it('normalises case, whitespace, duplicates and empty segments', () => {
    expect(parse('language=%20en%20/EN//s/%20FR%20').language).toEqual([
      'EN',
      'S',
      'FR',
    ]);
  });

  it('retains unavailable or unknown explicit codes', () => {
    expect(parse('language=zz').language).toEqual(['ZZ']);
  });

  it('combines language parameters with the existing filters', () => {
    expect(
      parse('type=women/discussion&weekday=monday&language=EN/S')
    ).toMatchObject({
      type: ['women', 'discussion'],
      weekday: ['monday'],
      language: ['EN', 'S'],
    });
  });

  it('serialises multiple languages using specification codes', () => {
    expect(
      formatUrl({ type: ['women'], language: ['EN', 'S'] }, defaults)
    ).toBe('/?type=women&language=EN/S');
  });

  it('preserves a legacy type-language URL without migrating its semantics', () => {
    const input = parse('type=women/spanish&language=FR');
    expect(input.type).toEqual(['women', 'spanish']);
    expect(input.language).toEqual(['FR']);
    expect(formatUrl({ ...input }, defaults)).toBe(
      '/?type=women/spanish&language=FR'
    );
  });

  it('round-trips a configured default and explicit empty override', () => {
    const settings = withLanguageDefault('EN');
    expect(parse('', settings).language).toEqual(['EN']);
    expect(parse('language=S', settings).language).toEqual(['S']);
    expect(parse('language=', settings).language).toEqual([]);
    expect(formatUrl({ language: [] }, settings)).toBe('/?language=');
    expect(formatUrl({}, settings)).toBe('/');
    const cleared = formatUrl({ type: ['women'], language: [] }, settings);
    expect(parse(cleared.split('?')[1], settings)).toMatchObject({
      type: ['women'],
      language: [],
    });
  });

  it('omits the empty language parameter when no default is configured', () => {
    expect(formatUrl({ language: [] }, defaults)).toBe('/');
  });

  it('ignores language parameters and defaults if the filter is disabled', () => {
    const settings = {
      ...withLanguageDefault('EN'),
      filters: defaults.filters.filter(filter => filter !== 'language'),
    };
    expect(parse('language=S&type=spanish', settings)).toMatchObject({
      language: [],
      type: ['spanish'],
    });
    expect(parse('', settings).language).toEqual([]);
    expect(formatUrl({ type: ['spanish'], language: ['EN'] }, settings)).toBe(
      '/?type=spanish'
    );
  });

  it('keeps the interface locale independent of the meeting language', () => {
    const settings: TSMLReactConfig = { ...defaults, language: 'fr' };
    const input = parse('language=EN/S', settings);
    expect(input.language).toEqual(['EN', 'S']);
    expect(formatUrl({ language: input.language }, settings)).toBe(
      '/?language=EN/S'
    );
    expect(settings.language).toBe('fr');
  });
});
