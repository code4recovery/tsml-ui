import { describe, expect, it } from 'vitest';

import { formatViewbox } from '../../../src/helpers/format-viewbox';

describe('formatViewbox', () => {
  it('pads the bounds and puts longitude first', () => {
    expect(
      formatViewbox({
        east: '-121.40347',
        north: '37.44669',
        south: '36.85316',
        west: '-122.1719',
      })
    ).toBe('-122.42190,36.60316,-121.15347,37.69669');
  });

  it('gives a single location an area', () => {
    expect(
      formatViewbox({ east: '10', north: '20', south: '20', west: '10' })
    ).toBe('9.75000,19.75000,10.25000,20.25000');
  });

  it('stays within valid coordinates', () => {
    expect(
      formatViewbox({
        east: '179.9',
        north: '89.9',
        south: '-89.9',
        west: '-179.9',
      })
    ).toBe('-180.00000,-90.00000,180.00000,90.00000');
  });

  it('handles bounds on the equator and prime meridian', () => {
    expect(
      formatViewbox({ east: '0', north: '0', south: '0', west: '0' })
    ).toBe('-0.25000,-0.25000,0.25000,0.25000');
  });

  it('is empty when bounds are not available', () => {
    expect(formatViewbox({ east: '', north: '', south: '', west: '' })).toBe(
      ''
    );
  });
});
