import { describe, expect, it } from 'vitest';

import { formatUrl, validateInput } from '../../../src/helpers';
import { defaults } from '../../../src/hooks';

describe('clearing configured defaults', () => {
  const settings = {
    ...defaults,
    defaults: { ...defaults.defaults, distance: 5, type: ['women'] },
  };

  const roundTrip = (input: Partial<TSMLReactConfig['defaults']>) =>
    validateInput(
      new URLSearchParams(formatUrl(input, settings).split('?')[1]),
      settings
    );

  it('applies defaults when there are no params', () => {
    expect(roundTrip({})).toMatchObject({ distance: 5, type: ['women'] });
  });

  it('remembers that a default was cleared', () => {
    const input = { ...settings.defaults, distance: undefined, type: [] };
    expect(roundTrip(input)).toMatchObject({ distance: undefined, type: [] });
  });

  it('keeps the URL clean when there is no default', () => {
    expect(formatUrl({ distance: undefined, type: [] }, defaults)).toBe('/');
  });
});
