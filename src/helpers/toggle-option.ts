import type { Index } from '../types';
import { getIndexByKey } from './get-index-by-key';

// get keys for a list of options and their descendants, in display order
export const getKeys = (options: Index[]): string[] =>
  options.flatMap(({ children, key }) => [key, ...getKeys(children ?? [])]);

// get the fewest keys that cover everything except one option
const getKeysExcept = (options: Index[], except: string): string[] =>
  options
    .filter(({ key, slugs }) => key !== except && slugs.length)
    .flatMap(({ children = [], key }) =>
      getKeys(children).includes(except)
        ? getKeysExcept(children, except)
        : [key]
    );

// select or unselect an option. selecting a parent covers all of its children,
// so they aren't listed separately. unselecting a child keeps its siblings
export function toggleOption(
  options: Index[],
  selected: string[],
  key: string,
  replaces: string[] = []
): string[] {
  const order = getKeys(options);
  const parents = getParents(options, key);
  const selectedParent = parents.find(parent => selected.includes(parent.key));
  const children = getKeys(getIndexByKey(options, key)?.children ?? []);

  // the option replaces its children, whether it's being selected or not
  const others = selected.filter(
    item => item !== key && !children.includes(item)
  );

  let keys: string[];
  if (selectedParent) {
    const parentKeys = parents.map(parent => parent.key);
    keys = [
      ...others.filter(item => !parentKeys.includes(item)),
      ...getKeysExcept(selectedParent.children ?? [], key),
    ];
  } else if (selected.includes(key)) {
    keys = others;
  } else {
    keys = [...others.filter(item => !replaces.includes(item)), key];
  }

  return [...new Set(keys)].sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

// get the options that contain an option, starting with the outermost
const getParents = (options: Index[], key: string): Index[] => {
  const parent = options.find(({ children }) =>
    getKeys(children ?? []).includes(key)
  );
  return parent ? [parent, ...getParents(parent.children ?? [], key)] : [];
};
