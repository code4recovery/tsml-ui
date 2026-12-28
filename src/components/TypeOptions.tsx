import { Fragment, useEffect, useId, useState } from 'react';

import { useNavigate } from 'react-router-dom';

import {
  formatUrl,
  getIndexByKey,
  formatString as i18n,
  resolveTypeGroups,
} from '../helpers';
import { useData, useInput, useSettings } from '../hooks';
import type { Index } from '../types';

// checkboxes for the types dropdown, organized into groups
export default function TypeOptions() {
  const { indexes } = useData();
  const { input } = useInput();
  const navigate = useNavigate();
  const { settings, strings } = useSettings();
  const id = useId();

  // start with groups open if they contain a selection
  const [expanded, setExpanded] = useState<string[]>(() =>
    input.type.map(key => getIndexByKey(indexes.type, key)?.group ?? '')
  );

  const toggleExpanded = (group: string) =>
    setExpanded(
      expanded.includes(group)
        ? expanded.filter(item => item !== group)
        : [...expanded, group]
    );

  // track the selection locally, since input only updates after navigating
  const [selected, setSelected] = useState(input.type);

  useEffect(() => {
    setSelected(input.type);
  }, [input.type]);

  const setTypes = (type: string[]) => {
    setSelected(type);
    navigate(formatUrl({ ...input, type }, settings));
  };

  const toggleType = (key: string) =>
    setTypes(
      selected.includes(key)
        ? selected.filter(type => type !== key)
        : [...selected, key].sort()
    );

  const renderOption = ({ key, name, slugs }: Index) => (
    <div className="tsml-dropdown__item" data-active="false" key={key}>
      <label className="tsml-dropdown__button">
        <input
          checked={selected.includes(key)}
          onChange={() => toggleType(key)}
          type="checkbox"
        />
        <span>{name}</span>
        <span
          aria-label={
            slugs.length === 1
              ? strings.match_single
              : i18n(strings.match_multiple, { count: slugs.length })
          }
          role="img"
        >
          {slugs.length}
        </span>
      </label>
    </div>
  );

  // options can have no meetings left after filtering out inactive ones
  const options = indexes.type.filter(({ slugs }) => slugs.length);

  const getItems = (group?: string) =>
    options.filter(option => option.group === group);

  // always visible. without groups, all of the types are listed here
  const sections = [
    getItems('attendance'),
    getItems('access'),
    getItems(undefined),
  ].filter(items => items.length);

  // expandable groups, in the order they're configured
  const typeGroups = Object.keys(resolveTypeGroups(settings.type_groups) ?? {});
  const groups = [...new Set([...typeGroups, 'other'])]
    .filter(group => !['access', 'attendance'].includes(group))
    .map(group => ({
      group,
      items: getItems(group),
      label: strings.type_groups[group] ?? group,
    }))
    .filter(({ items }) => items.length);

  return (
    <>
      <div className="tsml-dropdown__item" data-active={!selected.length}>
        <button
          className="tsml-dropdown__button"
          onClick={() => setTypes([])}
          type="button"
        >
          {strings.type_any}
        </button>
      </div>
      {sections.map((items, index) => (
        <Fragment key={index}>
          <hr />
          {items.map(renderOption)}
        </Fragment>
      ))}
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
