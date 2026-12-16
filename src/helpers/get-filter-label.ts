import type { Index } from '../types';
import { getIndexByKey } from './get-index-by-key';

export function getFilterLabel(
  options: Index[],
  filter: string,
  value: string,
  strings: Translation
): string {
  return (
    getIndexByKey(options, value)?.name ??
    (filter === 'language' ? (strings.types[value] ?? value) : value)
  );
}
