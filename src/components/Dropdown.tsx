import {
  Dispatch,
  Fragment,
  KeyboardEvent,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from 'react';

import { useNavigate } from 'react-router-dom';
import {
  formatSlug,
  formatUrl,
  getIndexByKey,
  formatString as i18n,
} from '../helpers';
import {
  type Data,
  useData,
  useInput,
  useLocation,
  useSettings,
} from '../hooks';
import { dropdownButtonCss, dropdownCss } from '../styles';
import type { Index } from '../types';

import TypeOptions from './TypeOptions';

// get keys for a list of options and their descendants, in display order
const getKeys = (options: Index[]): string[] =>
  options.flatMap(({ children, key }) => [key, ...getKeys(children ?? [])]);

export default function Dropdown({
  defaultValue,
  filter,
  open,
  setDropdown,
}: {
  defaultValue: string;
  filter: keyof Data['indexes'];
  open: boolean;
  setDropdown: Dispatch<SetStateAction<string | undefined>>;
}) {
  const { indexes } = useData();
  const navigate = useNavigate();
  const { settings, strings } = useSettings();
  const { input } = useInput();
  const { waitingForLocation } = useLocation();
  const options = indexes[filter];
  const button = useRef<HTMLButtonElement>(null);

  // distance is a maximum, so only one can be selected
  const multiple = filter !== 'distance';
  const values: string[] = multiple
    ? input[filter]
    : input.distance
      ? [`${input.distance}`]
      : [];

  // start with options open if they contain a selection
  const [expanded, setExpanded] = useState<string[]>(() =>
    getKeys(options).filter(key =>
      getKeys(getIndexByKey(options, key)?.children ?? []).some(child =>
        values.includes(child)
      )
    )
  );

  const toggleExpanded = (key: string) =>
    setExpanded(
      expanded.includes(key)
        ? expanded.filter(item => item !== key)
        : [...expanded, key]
    );

  // track the selection locally, since input only updates after navigating
  const [selected, setSelected] = useState(values);

  useEffect(() => {
    setSelected(values);
  }, [values.join('/')]);

  const setValues = (keys: string[]) => {
    setSelected(keys);
    navigate(
      formatUrl(
        {
          ...input,
          [filter]: multiple
            ? keys
            : keys.length
              ? parseInt(keys[0])
              : undefined,
        },
        settings
      )
    );
  };

  // a meeting is either open or closed, so selecting one unselects the other.
  // these codes have the same meaning in every program
  const openClosed =
    filter === 'type'
      ? ['O', 'C'].map(type =>
          formatSlug(strings.types[type as keyof typeof strings.types])
        )
      : [];

  const toggleValue = (key: string) => {
    if (selected.includes(key)) {
      setValues(selected.filter(item => item !== key));
      return;
    }
    const replaces = openClosed.includes(key) ? openClosed : [];
    const order = getKeys(options);
    setValues(
      [...selected.filter(item => !replaces.includes(item)), key].sort(
        (a, b) => order.indexOf(a) - order.indexOf(b)
      )
    );
  };

  const renderOption = ({ children, key, name, slugs }: Index) => {
    if (!slugs.length) return null;

    const content = (
      <>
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
      </>
    );

    return (
      <Fragment key={key}>
        <div
          className="tsml-dropdown__item"
          data-active={!multiple && selected.includes(key)}
        >
          {multiple ? (
            <label className="tsml-dropdown__button">
              <input
                checked={selected.includes(key)}
                onChange={() => toggleValue(key)}
                type="checkbox"
              />
              {content}
            </label>
          ) : (
            <button
              className="tsml-dropdown__button"
              onClick={() => setValues([key])}
              type="button"
            >
              {content}
            </button>
          )}
          {!!children?.length && (
            <button
              aria-label={
                expanded.includes(key) ? strings.collapse : strings.expand
              }
              className="tsml-dropdown__expand"
              data-expanded={expanded.includes(key)}
              onClick={() => toggleExpanded(key)}
              type="button"
            />
          )}
        </div>
        {!!children?.length && (
          <div
            className="tsml-dropdown__children"
            data-expanded={expanded.includes(key)}
          >
            {children.map(renderOption)}
          </div>
        )}
      </Fragment>
    );
  };

  // menus stay open while selecting, so they need a keyboard way out
  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Escape' || !open) return;
    setDropdown(undefined);
    button.current?.focus();
  };

  const label =
    multiple && values.length > 1
      ? i18n(strings[`${filter}_multiple`], { count: values.length })
      : values.map(value => getIndexByKey(options, value)?.name).join(' + ');

  return (
    <div css={dropdownCss} onKeyDown={handleKeyDown}>
      <button
        aria-expanded={open}
        css={dropdownButtonCss}
        disabled={filter === 'distance' && waitingForLocation}
        id={filter}
        onClick={e => {
          setDropdown(open ? undefined : filter);
          e.stopPropagation();
        }}
        ref={button}
      >
        {values?.length && options?.length ? label : defaultValue}
      </button>
      <div
        aria-labelledby={filter}
        className="tsml-dropdown"
        // keep the menu open while selecting
        onClick={multiple ? e => e.stopPropagation() : undefined}
        style={{ display: open ? 'block' : 'none' }}
      >
        <div className="tsml-dropdown__item" data-active={!selected.length}>
          <button
            className="tsml-dropdown__button"
            onClick={() => setValues([])}
            type="button"
          >
            {defaultValue}
          </button>
        </div>
        {filter === 'type' ? (
          <TypeOptions renderOption={renderOption} selected={selected} />
        ) : (
          <>
            {!!options?.length && <hr />}
            {options?.map(renderOption)}
          </>
        )}
      </div>
    </div>
  );
}
