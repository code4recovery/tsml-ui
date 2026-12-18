import type { Index } from '../types';
import { formatSlug } from './format-slug';
import { isMeetingLanguageType } from './meeting-languages';

export function getVisibleTypeOptions(
  options: Index[],
  types: Record<string, string>,
  selectedTypes: string[],
  showLanguageFilter: boolean
): Index[] {
  if (!showLanguageFilter) {
    return options;
  }

  const languageKeys = new Set(
    Object.entries(types)
      .filter(([code]) => isMeetingLanguageType(code))
      .map(([, name]) => formatSlug(name))
  );

  const nonLanguageKeys = new Set(
    Object.entries(types)
      .filter(([code]) => !isMeetingLanguageType(code))
      .map(([, name]) => formatSlug(name))
  );

  return options.filter(
    option =>
      !languageKeys.has(option.key) ||
      nonLanguageKeys.has(option.key) ||
      selectedTypes.includes(option.key)
  );
}
