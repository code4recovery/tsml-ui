import {
  Dispatch,
  Fragment,
  MouseEvent,
  SetStateAction,
  useId,
  useState,
} from 'react';

import { useNavigate } from 'react-router-dom';
import { formatUrl, getFilterLabel, formatString as i18n } from '../helpers';
import {
  type Data,
  useData,
  useInput,
  useLocation,
  useSettings,
} from '../hooks';
import { dropdownButtonCss, dropdownCss } from '../styles';
import type { Index } from '../types';

export default function Dropdown({
  defaultValue,
  filter,
  open,
  setDropdown,
  optionsOverride,
  showLanguageSubmenu = false,
}: {
  defaultValue: string;
  filter: keyof Data['indexes'];
  open: boolean;
  setDropdown: Dispatch<SetStateAction<string | undefined>>;
  optionsOverride?: Index[];
  showLanguageSubmenu?: boolean;
}) {
  const { indexes } = useData();
  const navigate = useNavigate();
  const { settings, strings } = useSettings();
  const { input } = useInput();
  const { waitingForLocation } = useLocation();
  const options = optionsOverride ?? indexes[filter];
  const values =
    filter === 'distance'
      ? input.distance
        ? [`${input.distance}`]
        : []
      : (input[filter as keyof typeof input] as string[]);
  const [expanded, setExpanded] = useState<string[]>([]);

  const [languageExpanded, setLanguageExpanded] = useState(
    input.language.length > 0
  );

  const languageSubmenuId = useId();
  // handle expand toggle
  const toggleExpanded = (e: MouseEvent<HTMLButtonElement>, key: string) => {
    e.preventDefault();
    e.stopPropagation();
    if (!expanded.includes(key)) {
      setExpanded(expanded.concat(key));
    } else {
      setExpanded(expanded.filter(item => item !== key));
    }
  };

  // set filter: pass it up to parent
  const setFilter = (
    e: MouseEvent<HTMLButtonElement>,
    filter: keyof typeof indexes,
    value?: string
  ) => {
    e.preventDefault();

    if (filter === 'distance') {
      navigate(
        formatUrl(
          { ...input, distance: value ? parseInt(value) : undefined },
          settings
        )
      );
    } else {
      // add or remove from filters
      let currentValues = [...(input[filter] as string[])];

      if (value) {
        const index = currentValues.indexOf(value);
        if (e.metaKey || e.ctrlKey) {
          if (index === -1) {
            currentValues.push(value);
            currentValues.sort();
          } else {
            // Remove the value
            currentValues.splice(index, 1);
          }
        } else {
          // Single value, directly set the value
          currentValues = [value];
        }
      } else {
        // Remove the filter from search params if no value is provided
        currentValues = [];
      }
      navigate(formatUrl({ ...input, [filter]: currentValues }, settings));
    }
  };

  const renderDropdownItem = (
    { key, name, slugs, children }: Index,
    parentExpanded: boolean = true,
    itemFilter: keyof Data['indexes'] = filter
  ) => {
    const itemValues = itemFilter === 'language' ? input.language : values;

    return !slugs.length ? null : (
      <Fragment key={key}>
        <div
          className="tsml-dropdown__item"
          data-active={itemValues.includes(key)}
        >
          <button
            className="tsml-dropdown__button"
            onClick={e => setFilter(e, itemFilter, key)}
            tabIndex={parentExpanded ? 0 : -1}
            aria-pressed={
              itemFilter === 'language' ? itemValues.includes(key) : undefined
            }
          >
            <span>{name}</span>
            <span
              aria-label={
                slugs.length === 1
                  ? strings.match_single
                  : i18n(strings.match_multiple, {
                      count: slugs.length,
                    })
              }
            >
              {slugs.length}
            </span>
          </button>

          {!!children?.length && (
            <button
              className="tsml-dropdown__expand"
              data-expanded={expanded.includes(key)}
              onClick={e => toggleExpanded(e, key)}
              aria-label={
                expanded.includes(key) ? strings.collapse : strings.expand
              }
            />
          )}
        </div>

        {!!children?.length && (
          <div
            className="tsml-dropdown__children"
            data-expanded={expanded.includes(key)}
          >
            {children.map(child =>
              renderDropdownItem(
                child,
                parentExpanded && expanded.includes(key),
                itemFilter
              )
            )}
          </div>
        )}
      </Fragment>
    );
  };

  // separate section above the other items
  const special = {
    type: ['active', 'in-person', 'online'],
  };

  const selectedLabels = [
    ...values.map(value => getFilterLabel(options, filter, value, strings)),
    ...(showLanguageSubmenu
      ? input.language.map(value =>
          getFilterLabel(indexes.language, 'language', value, strings)
        )
      : []),
  ];

  const buttonLabel = selectedLabels.length
    ? selectedLabels.join(' + ')
    : defaultValue;

  return (
    <div css={dropdownCss}>
      <button
        aria-expanded={open}
        css={dropdownButtonCss}
        disabled={filter === 'distance' && waitingForLocation}
        id={filter}
        onClick={e => {
          setDropdown(open ? undefined : filter);
          e.stopPropagation();
        }}
      >
        <span
          className={
            showLanguageSubmenu ? 'tsml-dropdown__combined-label' : undefined
          }
        >
          {buttonLabel}
        </span>
      </button>
      <div
        aria-labelledby={filter}
        className="tsml-dropdown"
        style={{ display: open ? 'block' : 'none' }}
      >
        <div data-active={!values.length} className="tsml-dropdown__item">
          <button
            className="tsml-dropdown__button"
            onClick={e => setFilter(e, filter, undefined)}
          >
            {defaultValue}
          </button>
        </div>
        {showLanguageSubmenu && (
          <>
            <hr />

            <div
              className="tsml-dropdown__item"
              data-active={input.language.length > 0}
            >
              <button
                type="button"
                className="tsml-dropdown__button tsml-dropdown__submenu-toggle"
                aria-expanded={languageExpanded}
                aria-controls={languageSubmenuId}
                onClick={e => {
                  e.stopPropagation();
                  setLanguageExpanded(previous => !previous);
                }}
              >
                {strings.language}
                {input.language.length > 0 ? ` (${input.language.length})` : ''}
              </button>
            </div>

            <div
              id={languageSubmenuId}
              className="tsml-dropdown__children tsml-dropdown__language-options"
              data-expanded={languageExpanded}
              hidden={!languageExpanded}
            >
              <div
                className="tsml-dropdown__item"
                data-active={!input.language.length}
              >
                <button
                  type="button"
                  className="tsml-dropdown__button"
                  onClick={e => setFilter(e, 'language', undefined)}
                  aria-pressed={!input.language.length}
                >
                  {strings.language_any}
                </button>
              </div>

              {indexes.language.map(option =>
                renderDropdownItem(option, languageExpanded, 'language')
              )}
            </div>
          </>
        )}
        {[
          options
            ?.filter(option =>
              special[filter as keyof typeof special]?.includes(option.key)
            )
            .sort(
              (a, b) =>
                special[filter as keyof typeof special]?.indexOf(a.key) -
                special[filter as keyof typeof special]?.indexOf(b.key)
            ),
          options?.filter(
            option =>
              !special[filter as keyof typeof special]?.includes(option.key)
          ),
        ]
          .filter(e => e.length)
          .map((group, index) => (
            <Fragment key={index}>
              <hr />
              {group.map(option => renderDropdownItem(option))}
            </Fragment>
          ))}
      </div>
    </div>
  );
}
