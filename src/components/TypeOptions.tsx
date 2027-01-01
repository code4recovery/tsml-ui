import { Fragment, type ReactNode, useId, useState } from 'react';

import { getIndexByKey, resolveTypeGroups } from '../helpers';
import { useData, useSettings } from '../hooks';
import type { Index } from '../types';

// options for the types dropdown, organized into groups
export default function TypeOptions({
  renderOption,
  selected,
}: {
  renderOption: (option: Index) => ReactNode;
  selected: string[];
}) {
  const { indexes } = useData();
  const { settings, strings } = useSettings();
  const id = useId();

  // start with groups open if they contain a selection
  const [expanded, setExpanded] = useState<string[]>(() =>
    selected.map(key => getIndexByKey(indexes.type, key)?.group ?? '')
  );

  const toggleExpanded = (group: string) =>
    setExpanded(
      expanded.includes(group)
        ? expanded.filter(item => item !== group)
        : [...expanded, group]
    );

  // options can have no meetings left after filtering out inactive ones
  const options = indexes.type.filter(({ slugs }) => slugs.length);

  const getItems = (group?: string) =>
    options.filter(option => option.group === group);

  // always visible. without groups, all of the types are listed here
  const attendance = getItems('attendance');
  const ungrouped = getItems(undefined);

  // expandable groups, in the order they're configured
  const typeGroups = Object.keys(resolveTypeGroups(settings.type_groups) ?? {});
  const groups = [...new Set([...typeGroups, 'other'])]
    .filter(group => group !== 'attendance')
    .map(group => ({
      group,
      items: getItems(group),
      label: strings.type_groups[group] ?? group,
    }))
    .filter(({ items }) => items.length);

  return (
    <>
      {!!attendance.length && <hr />}
      {attendance.map(renderOption)}
      {!!ungrouped.length && <hr />}
      {ungrouped.map(renderOption)}
      {!!groups.length && <hr />}
      {groups.map(({ group, items, label }, index) => {
        const count = items.filter(({ key }) => selected.includes(key)).length;
        const open = expanded.includes(group);
        return (
          <Fragment key={group}>
            <div className="tsml-dropdown__item" data-active="false">
              <button
                aria-controls={`${id}-${index}`}
                aria-expanded={open}
                className="tsml-dropdown__group"
                onClick={() => toggleExpanded(group)}
                type="button"
              >
                <span className="tsml-dropdown__button">
                  {label}
                  {!!count && ` (${count})`}
                </span>
                <span className="tsml-dropdown__expand" data-expanded={open} />
              </button>
            </div>
            <div
              aria-label={label}
              className="tsml-dropdown__children"
              data-expanded={open}
              id={`${id}-${index}`}
              role="group"
            >
              {items.map(renderOption)}
            </div>
          </Fragment>
        );
      })}
    </>
  );
}
